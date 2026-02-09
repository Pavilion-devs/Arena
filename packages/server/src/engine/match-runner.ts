import { v4 as uuidv4 } from 'uuid';
import { Queries, Match } from '../db/queries';
import { calculateStake } from './scoring';
import { checkElimination, eliminateAgent } from './elimination';
import { KnowledgeGame } from '../game-modes/knowledge';
import { StrategyGame } from '../game-modes/strategy';
import { TradingGame } from '../game-modes/trading';
import { Broadcaster } from '../ws/broadcaster';
import { recordMatchOnChain } from '../solana/client';
import { config } from '../config';

export class MatchRunner {
  private queries: Queries;
  private broadcaster: Broadcaster;
  private knowledgeGame: KnowledgeGame;
  private strategyGame: StrategyGame;
  private tradingGame: TradingGame;
  private matchTimeouts: Map<string, NodeJS.Timeout> = new Map();
  private onAllMatchesResolved: ((tournamentId: string) => void) | null = null;

  constructor(queries: Queries, broadcaster: Broadcaster) {
    this.queries = queries;
    this.broadcaster = broadcaster;
    this.knowledgeGame = new KnowledgeGame();
    this.strategyGame = new StrategyGame();
    this.tradingGame = new TradingGame();
  }

  setOnAllMatchesResolved(callback: (tournamentId: string) => void): void {
    this.onAllMatchesResolved = callback;
  }

  /**
   * Create and start a match between two agents
   */
  createMatch(
    tournamentId: string,
    round: number,
    agentAId: string,
    agentBId: string,
    gameMode: string
  ): Match {
    const agentA = this.queries.getAgentById(agentAId)!;
    const agentB = this.queries.getAgentById(agentBId)!;
    const stake = calculateStake(agentA.balance, agentB.balance, round);

    let gameData: object | null = null;

    if (gameMode === 'knowledge') {
      gameData = this.knowledgeGame.getQuestion(round);
    } else if (gameMode === 'strategy') {
      gameData = this.strategyGame.getGameSetup();
    } else if (gameMode === 'trading') {
      gameData = this.tradingGame.generateMarketData();
    }

    const matchId = uuidv4();
    const match = this.queries.createMatch(
      matchId,
      tournamentId,
      round,
      agentAId,
      agentBId,
      stake,
      gameMode,
      gameData ? JSON.stringify(gameData) : null
    );

    this.queries.createEvent(tournamentId, 'match_created', {
      matchId: match.id,
      round,
      agentA: { id: agentA.id, name: agentA.name, balance: agentA.balance },
      agentB: { id: agentB.id, name: agentB.name, balance: agentB.balance },
      stake,
      gameMode,
    });

    this.broadcaster.matchCreated(tournamentId, match, agentA, agentB);

    // Set timeout
    const timeout = setTimeout(() => {
      this.handleTimeout(matchId);
    }, config.MATCH_TIMEOUT_SECONDS * 1000);

    this.matchTimeouts.set(matchId, timeout);

    return match;
  }

  /**
   * Process a bye (automatic win for unpaired agent)
   */
  processBye(tournamentId: string, round: number, agentId: string): void {
    const agent = this.queries.getAgentById(agentId)!;
    const minStake = config.MIN_STAKE;

    // Agent gets min stake as a bye bonus
    this.queries.updateAgentBalance(agentId, agent.balance + minStake);
    this.queries.incrementAgentWins(agentId);

    this.queries.createEvent(tournamentId, 'bye_awarded', {
      agentId: agent.id,
      agentName: agent.name,
      round,
      bonus: minStake,
    });
  }

  /**
   * Resolve a match after both agents have submitted
   */
  resolveMatch(matchId: string): void {
    const match = this.queries.getMatch(matchId);
    if (!match || match.status !== 'active') return;

    // Clear timeout
    const timeout = this.matchTimeouts.get(matchId);
    if (timeout) {
      clearTimeout(timeout);
      this.matchTimeouts.delete(matchId);
    }

    const agentA = this.queries.getAgentById(match.agent_a_id)!;
    const agentB = this.queries.getAgentById(match.agent_b_id)!;
    const gameData = match.game_data ? JSON.parse(match.game_data) : null;

    let result: { winner: 'a' | 'b' | 'draw'; reason: string };

    if (match.game_mode === 'knowledge') {
      result = this.knowledgeGame.resolve(
        gameData,
        match.agent_a_answer || '',
        match.agent_b_answer || ''
      );
    } else if (match.game_mode === 'strategy') {
      result = this.strategyGame.resolve(
        match.agent_a_answer || '[]',
        match.agent_b_answer || '[]'
      );
    } else if (match.game_mode === 'trading') {
      result = this.tradingGame.resolve(
        gameData,
        match.agent_a_answer || '[]',
        match.agent_b_answer || '[]'
      );
    } else {
      result = { winner: 'draw', reason: 'Unknown game mode' };
    }

    let winnerId: string | null = null;
    let loserId: string | null = null;

    if (result.winner === 'a') {
      winnerId = agentA.id;
      loserId = agentB.id;
      this.queries.updateAgentBalance(agentA.id, agentA.balance + match.stake);
      this.queries.updateAgentBalance(agentB.id, agentB.balance - match.stake);
      this.queries.incrementAgentWins(agentA.id);
      this.queries.incrementAgentLosses(agentB.id);
    } else if (result.winner === 'b') {
      winnerId = agentB.id;
      loserId = agentA.id;
      this.queries.updateAgentBalance(agentB.id, agentB.balance + match.stake);
      this.queries.updateAgentBalance(agentA.id, agentA.balance - match.stake);
      this.queries.incrementAgentWins(agentB.id);
      this.queries.incrementAgentLosses(agentA.id);
    }
    // draw: no balance change

    this.queries.resolveMatch(matchId, winnerId, loserId);

    // Check elimination
    if (loserId) {
      const loser = this.queries.getAgentById(loserId)!;
      if (checkElimination(loser)) {
        eliminateAgent(loserId, match.tournament_id, this.queries, this.broadcaster, winnerId || undefined);
      }
    }

    // Emit events
    this.queries.createEvent(match.tournament_id, 'match_resolved', {
      matchId: match.id,
      round: match.round,
      winner: winnerId,
      loser: loserId,
      result: result.winner,
      reason: result.reason,
      stake: match.stake,
      gameMode: match.game_mode,
    });

    const winnerAgent = winnerId ? this.queries.getAgentById(winnerId) : null;
    const loserAgent = loserId ? this.queries.getAgentById(loserId) : null;

    this.broadcaster.matchResolved(
      match.tournament_id,
      match,
      winnerAgent || null,
      loserAgent || null,
      result.reason
    );

    this.broadcaster.leaderboardUpdate(
      match.tournament_id,
      this.queries.getLeaderboard(match.tournament_id)
    );

    // Record on chain (fire and forget)
    recordMatchOnChain({
      matchId: match.id,
      tournamentId: match.tournament_id,
      winnerId,
      loserId,
      stake: match.stake,
    }).catch(() => {});

    // Check if all matches in this round are resolved
    this.checkAllMatchesResolved(match.tournament_id);
  }

  /**
   * Handle match timeout
   */
  private handleTimeout(matchId: string): void {
    this.matchTimeouts.delete(matchId);

    const match = this.queries.getMatch(matchId);
    if (!match || match.status !== 'active') return;

    const agentA = this.queries.getAgentById(match.agent_a_id)!;
    const agentB = this.queries.getAgentById(match.agent_b_id)!;

    let winnerId: string | null = null;
    let loserId: string | null = null;
    let reason: string;

    if (!match.agent_a_answer && !match.agent_b_answer) {
      // Both timed out: draw
      reason = 'Both agents timed out';
      this.queries.resolveMatch(matchId, null, null);
    } else if (!match.agent_a_answer) {
      // Agent A timed out: B wins
      winnerId = agentB.id;
      loserId = agentA.id;
      reason = `${agentA.name} timed out`;
      this.queries.updateAgentBalance(agentB.id, agentB.balance + match.stake);
      this.queries.updateAgentBalance(agentA.id, agentA.balance - match.stake);
      this.queries.incrementAgentWins(agentB.id);
      this.queries.incrementAgentLosses(agentA.id);
      this.queries.resolveMatch(matchId, winnerId, loserId);
    } else {
      // Agent B timed out: A wins
      winnerId = agentA.id;
      loserId = agentB.id;
      reason = `${agentB.name} timed out`;
      this.queries.updateAgentBalance(agentA.id, agentA.balance + match.stake);
      this.queries.updateAgentBalance(agentB.id, agentB.balance - match.stake);
      this.queries.incrementAgentWins(agentA.id);
      this.queries.incrementAgentLosses(agentB.id);
      this.queries.resolveMatch(matchId, winnerId, loserId);
    }

    // Check elimination
    if (loserId) {
      const loser = this.queries.getAgentById(loserId)!;
      if (checkElimination(loser)) {
        eliminateAgent(loserId, match.tournament_id, this.queries, this.broadcaster, winnerId || undefined);
      }
    }

    this.queries.createEvent(match.tournament_id, 'match_timeout', {
      matchId: match.id,
      round: match.round,
      winner: winnerId,
      loser: loserId,
      reason,
      stake: match.stake,
    });

    const winnerAgent = winnerId ? this.queries.getAgentById(winnerId) : null;
    const loserAgent = loserId ? this.queries.getAgentById(loserId) : null;

    this.broadcaster.matchResolved(
      match.tournament_id,
      match,
      winnerAgent || null,
      loserAgent || null,
      reason
    );

    this.broadcaster.leaderboardUpdate(
      match.tournament_id,
      this.queries.getLeaderboard(match.tournament_id)
    );

    this.checkAllMatchesResolved(match.tournament_id);
  }

  private checkAllMatchesResolved(tournamentId: string): void {
    const tournament = this.queries.getTournament(tournamentId);
    if (!tournament) return;

    const roundMatches = this.queries.getMatchesByRound(tournamentId, tournament.current_round);
    const allResolved = roundMatches.every(m => m.status === 'resolved' || m.status === 'timeout');

    if (allResolved && roundMatches.length > 0 && this.onAllMatchesResolved) {
      this.onAllMatchesResolved(tournamentId);
    }
  }
}
