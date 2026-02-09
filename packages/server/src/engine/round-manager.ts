import { Queries } from '../db/queries';
import { pairAgents } from './matchmaker';
import { MatchRunner } from './match-runner';
import { checkElimination, eliminateAgent } from './elimination';
import { Broadcaster } from '../ws/broadcaster';
import { distributePrizesOnChain } from '../solana/client';

export class RoundManager {
  private queries: Queries;
  private matchRunner: MatchRunner;
  private broadcaster: Broadcaster;

  constructor(queries: Queries, matchRunner: MatchRunner, broadcaster: Broadcaster) {
    this.queries = queries;
    this.matchRunner = matchRunner;
    this.broadcaster = broadcaster;

    // Wire up auto-advance when all matches resolve
    this.matchRunner.setOnAllMatchesResolved((tournamentId: string) => {
      this.onRoundComplete(tournamentId);
    });
  }

  /**
   * Determine game mode based on round number
   */
  getGameMode(round: number): string {
    if (round >= 1 && round <= 3) return 'knowledge';
    if (round >= 4 && round <= 6) return 'strategy';
    if (round >= 7 && round <= 9) return 'trading';
    // Round 10+: rotating
    const modes = ['knowledge', 'strategy', 'trading'];
    return modes[(round - 10) % 3];
  }

  /**
   * Start a new round in the tournament
   */
  startRound(tournamentId: string): void {
    const tournament = this.queries.getTournament(tournamentId)!;
    const newRound = tournament.current_round + 1;
    const gameMode = this.getGameMode(newRound);

    this.queries.updateTournamentRound(tournamentId, newRound);

    const activeAgents = this.queries.getActiveAgentsByTournament(tournamentId);

    // Check for tournament completion
    if (activeAgents.length <= 1) {
      this.completeTournament(tournamentId, activeAgents[0]?.id || null);
      return;
    }

    // After 40 rounds with 2 agents, declare the one with highest balance as champion
    if (activeAgents.length === 2 && newRound > 40) {
      const sorted = [...activeAgents].sort((a, b) => b.balance - a.balance);
      this.completeTournament(tournamentId, sorted[0].id);
      return;
    }

    // Finals logic: 3 or fewer agents, round-robin style
    if (activeAgents.length <= 3) {
      this.startFinals(tournamentId, newRound, gameMode, activeAgents);
      return;
    }

    const { pairings, bye } = pairAgents(activeAgents);

    this.queries.createEvent(tournamentId, 'round_started', {
      round: newRound,
      gameMode,
      matchCount: pairings.length,
      byeAgent: bye?.agent.id || null,
      activeAgents: activeAgents.length,
    });

    this.broadcaster.roundStarted(tournamentId, newRound, gameMode, activeAgents.length);

    // Create matches
    for (const pairing of pairings) {
      this.matchRunner.createMatch(
        tournamentId,
        newRound,
        pairing.agentA.id,
        pairing.agentB.id,
        gameMode
      );
    }

    // Process bye
    if (bye) {
      this.matchRunner.processBye(tournamentId, newRound, bye.agent.id);
    }
  }

  /**
   * Start finals round (3 or fewer agents)
   */
  private startFinals(
    tournamentId: string,
    round: number,
    gameMode: string,
    agents: { id: string; name: string; balance: number }[]
  ): void {
    if (agents.length === 2) {
      // Head to head final
      this.matchRunner.createMatch(
        tournamentId,
        round,
        agents[0].id,
        agents[1].id,
        gameMode
      );

      this.queries.createEvent(tournamentId, 'finals_started', {
        round,
        gameMode,
        type: 'head_to_head',
        agents: agents.map(a => ({ id: a.id, name: a.name, balance: a.balance })),
      });
    } else if (agents.length === 3) {
      // Round-robin: each plays each
      this.matchRunner.createMatch(tournamentId, round, agents[0].id, agents[1].id, gameMode);
      this.matchRunner.createMatch(tournamentId, round, agents[0].id, agents[2].id, gameMode);
      this.matchRunner.createMatch(tournamentId, round, agents[1].id, agents[2].id, gameMode);

      this.queries.createEvent(tournamentId, 'finals_started', {
        round,
        gameMode,
        type: 'round_robin',
        agents: agents.map(a => ({ id: a.id, name: a.name, balance: a.balance })),
      });
    }

    this.broadcaster.roundStarted(tournamentId, round, gameMode, agents.length);
  }

  /**
   * Called when all matches in a round are resolved
   */
  private onRoundComplete(tournamentId: string): void {
    const tournament = this.queries.getTournament(tournamentId);
    if (!tournament || tournament.status !== 'active') return;

    // Eliminate broke agents
    const agents = this.queries.getActiveAgentsByTournament(tournamentId);
    for (const agent of agents) {
      if (checkElimination(agent)) {
        eliminateAgent(agent.id, tournamentId, this.queries, this.broadcaster);
      }
    }

    // Sudden death: after round 15, eliminate lowest-balance agent each round
    // This prevents infinite stalemates when balances oscillate
    let remaining = this.queries.getActiveAgentsByTournament(tournamentId);
    if (tournament.current_round >= 15 && remaining.length > 3) {
      const sorted = [...remaining].sort((a, b) => a.balance - b.balance);
      const weakest = sorted[0];
      if (weakest) {
        eliminateAgent(weakest.id, tournamentId, this.queries, this.broadcaster);

        this.queries.createEvent(tournamentId, 'sudden_death', {
          round: tournament.current_round,
          eliminatedAgent: { id: weakest.id, name: weakest.name, balance: weakest.balance },
          reason: 'Lowest balance in sudden death round',
        });
      }
    }

    // Check remaining
    remaining = this.queries.getActiveAgentsByTournament(tournamentId);

    if (remaining.length <= 1) {
      this.completeTournament(tournamentId, remaining[0]?.id || null);
      return;
    }

    // Auto-advance to next round
    this.startRound(tournamentId);
  }

  /**
   * Manually advance the round (debug/admin)
   */
  advanceRound(tournamentId: string): void {
    // Force-resolve any active matches as timeouts
    const tournament = this.queries.getTournament(tournamentId);
    if (!tournament) return;

    const activeMatches = this.queries.getMatchesByRound(tournamentId, tournament.current_round)
      .filter(m => m.status === 'active');

    for (const match of activeMatches) {
      this.queries.updateMatchStatus(match.id, 'timeout');
      this.queries.resolveMatch(match.id, null, null);
    }

    this.onRoundComplete(tournamentId);
  }

  /**
   * Complete the tournament
   */
  private completeTournament(tournamentId: string, championId: string | null): void {
    if (championId) {
      this.queries.updateAgentStatus(championId, 'champion');
      this.queries.updateTournamentChampion(tournamentId, championId);
    } else {
      this.queries.updateTournamentStatus(tournamentId, 'completed');
    }

    const champion = championId ? this.queries.getAgentById(championId) || null : null;
    const tournament = this.queries.getTournament(tournamentId)!;

    this.queries.createEvent(tournamentId, 'tournament_complete', {
      tournamentId,
      champion: champion ? {
        id: champion.id,
        name: champion.name,
        balance: champion.balance,
        wins: champion.wins,
        kills: champion.kills,
      } : null,
      prizePool: tournament.prize_pool,
    });

    this.broadcaster.tournamentComplete(tournamentId, champion, tournament.prize_pool);

    // Record on chain
    if (champion) {
      distributePrizesOnChain({
        tournamentId,
        championId: champion.id,
        championWallet: champion.wallet_address,
        prizePool: tournament.prize_pool,
      }).catch(() => {});
    }
  }

  /**
   * Check if the current round is complete
   */
  checkRoundComplete(tournamentId: string): boolean {
    const tournament = this.queries.getTournament(tournamentId);
    if (!tournament) return false;

    const roundMatches = this.queries.getMatchesByRound(tournamentId, tournament.current_round);
    return roundMatches.every(m => m.status === 'resolved' || m.status === 'timeout');
  }
}
