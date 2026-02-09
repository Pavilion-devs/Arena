import { WsServer } from './server';
import { Agent, Match } from '../db/queries';

export class Broadcaster {
  private wsServer: WsServer | null = null;

  setWsServer(wsServer: WsServer): void {
    this.wsServer = wsServer;
  }

  private broadcast(tournamentId: string, event: object): void {
    if (this.wsServer) {
      this.wsServer.broadcastToTournament(tournamentId, event);
    }
  }

  matchCreated(tournamentId: string, match: Match, agentA: Agent, agentB: Agent): void {
    this.broadcast(tournamentId, {
      type: 'match_created',
      data: {
        matchId: match.id,
        round: match.round,
        gameMode: match.game_mode,
        stake: match.stake,
        agentA: { id: agentA.id, name: agentA.name, balance: agentA.balance },
        agentB: { id: agentB.id, name: agentB.name, balance: agentB.balance },
      },
      timestamp: new Date().toISOString(),
    });
  }

  matchResolved(
    tournamentId: string,
    match: Match,
    winner: Agent | null,
    loser: Agent | null,
    reason: string
  ): void {
    this.broadcast(tournamentId, {
      type: 'match_resolved',
      data: {
        matchId: match.id,
        round: match.round,
        gameMode: match.game_mode,
        stake: match.stake,
        winner: winner ? { id: winner.id, name: winner.name, balance: winner.balance } : null,
        loser: loser ? { id: loser.id, name: loser.name, balance: loser.balance } : null,
        reason,
      },
      timestamp: new Date().toISOString(),
    });
  }

  agentEliminated(
    tournamentId: string,
    agentId: string,
    agentName: string,
    eliminatedBy: string | null
  ): void {
    this.broadcast(tournamentId, {
      type: 'agent_eliminated',
      data: { agentId, agentName, eliminatedBy },
      timestamp: new Date().toISOString(),
    });
  }

  agentJoined(tournamentId: string, agentId: string, agentName: string): void {
    this.broadcast(tournamentId, {
      type: 'agent_joined',
      data: { agentId, agentName },
      timestamp: new Date().toISOString(),
    });
  }

  roundStarted(tournamentId: string, round: number, gameMode: string, activeAgents: number): void {
    this.broadcast(tournamentId, {
      type: 'round_started',
      data: { round, gameMode, activeAgents },
      timestamp: new Date().toISOString(),
    });
  }

  leaderboardUpdate(tournamentId: string, agents: Agent[]): void {
    this.broadcast(tournamentId, {
      type: 'leaderboard_update',
      data: {
        leaderboard: agents.map((a, i) => ({
          rank: i + 1,
          id: a.id,
          name: a.name,
          balance: a.balance,
          wins: a.wins,
          losses: a.losses,
          kills: a.kills,
          status: a.status,
        })),
      },
      timestamp: new Date().toISOString(),
    });
  }

  tournamentComplete(
    tournamentId: string,
    champion: Agent | null,
    prizePool: number
  ): void {
    this.broadcast(tournamentId, {
      type: 'tournament_complete',
      data: {
        champion: champion ? {
          id: champion.id,
          name: champion.name,
          balance: champion.balance,
          wins: champion.wins,
          kills: champion.kills,
        } : null,
        prizePool,
      },
      timestamp: new Date().toISOString(),
    });
  }
}
