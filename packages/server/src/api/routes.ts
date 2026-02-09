import { Router } from 'express';
import { Queries } from '../db/queries';
import { createAuthMiddleware } from './auth';
import { createTournamentsRouter } from './tournaments';
import { createAgentsRouter } from './agents';
import { createInvitesRouter } from './invites';
import { createAdminRouter } from './admin';
import { MatchRunner } from '../engine/match-runner';
import { RoundManager } from '../engine/round-manager';
import { Broadcaster } from '../ws/broadcaster';

export function createApiRouter(
  queries: Queries,
  matchRunner: MatchRunner,
  roundManager: RoundManager,
  broadcaster: Broadcaster
): Router {
  const router = Router();
  const authMiddleware = createAuthMiddleware(queries);

  const agentsRouter = createAgentsRouter(queries, authMiddleware, matchRunner, broadcaster);

  // Mount sub-routers
  router.use('/tournaments', createTournamentsRouter(queries));
  router.use('/agents', agentsRouter);
  // Also mount agents router at root so /tournaments/:id/join, /matches/:id/submit work
  router.use('/', agentsRouter);
  router.use('/invite', createInvitesRouter(queries, broadcaster));
  router.use('/admin', createAdminRouter(queries, authMiddleware, roundManager));

  // Public agent endpoints
  router.get('/agents/:id', (req, res) => {
    const agent = queries.getAgentById(req.params.id);
    if (!agent) {
      res.status(404).json({ error: 'Agent not found' });
      return;
    }
    res.json({
      agent: {
        id: agent.id,
        name: agent.name,
        balance: agent.balance,
        wins: agent.wins,
        losses: agent.losses,
        kills: agent.kills,
        status: agent.status,
        tournament_id: agent.tournament_id,
      },
    });
  });

  router.get('/agents/:id/matches', (req, res) => {
    const agent = queries.getAgentById(req.params.id);
    if (!agent) {
      res.status(404).json({ error: 'Agent not found' });
      return;
    }
    const matches = queries.getMatchesByAgent(req.params.id);
    const enriched = matches.map(m => {
      const agentA = queries.getAgentById(m.agent_a_id);
      const agentB = queries.getAgentById(m.agent_b_id);
      return {
        id: m.id,
        tournament_id: m.tournament_id,
        round: m.round,
        agent_a: agentA ? { id: agentA.id, name: agentA.name, balance: agentA.balance, wins: agentA.wins, losses: agentA.losses, kills: agentA.kills, status: agentA.status } : null,
        agent_b: agentB ? { id: agentB.id, name: agentB.name, balance: agentB.balance, wins: agentB.wins, losses: agentB.losses, kills: agentB.kills, status: agentB.status } : null,
        winner_id: m.winner_id,
        loser_id: m.loser_id,
        stake: m.stake,
        game_mode: m.game_mode,
        game_data: m.game_data ? JSON.parse(m.game_data) : null,
        status: m.status,
        created_at: m.created_at,
        resolved_at: m.resolved_at,
      };
    });
    res.json({ matches: enriched });
  });

  // Public match endpoint
  router.get('/matches/:id', (req, res) => {
    const match = queries.getMatch(req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const agentA = queries.getAgentById(match.agent_a_id);
    const agentB = queries.getAgentById(match.agent_b_id);
    res.json({
      match: {
        id: match.id,
        tournament_id: match.tournament_id,
        round: match.round,
        agent_a: agentA ? { id: agentA.id, name: agentA.name, balance: agentA.balance, wins: agentA.wins, losses: agentA.losses, kills: agentA.kills, status: agentA.status } : null,
        agent_b: agentB ? { id: agentB.id, name: agentB.name, balance: agentB.balance, wins: agentB.wins, losses: agentB.losses, kills: agentB.kills, status: agentB.status } : null,
        winner_id: match.winner_id,
        loser_id: match.loser_id,
        stake: match.stake,
        game_mode: match.game_mode,
        game_data: match.game_data ? JSON.parse(match.game_data) : null,
        status: match.status,
        created_at: match.created_at,
        resolved_at: match.resolved_at,
      },
    });
  });

  // Health check
  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return router;
}
