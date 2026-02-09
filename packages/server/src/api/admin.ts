import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Queries } from '../db/queries';
import { createAuthMiddleware } from './auth';
import { RoundManager } from '../engine/round-manager';
import { generateInviteCode } from '../recruitment/invite-generator';

export function createAdminRouter(
  queries: Queries,
  authMiddleware: ReturnType<typeof createAuthMiddleware>,
  roundManager: RoundManager
): Router {
  const router = Router();
  const { requireAdmin } = authMiddleware;

  // POST /api/v1/admin/tournaments - create tournament
  router.post('/tournaments', requireAdmin, (req: Request, res: Response) => {
    const { name, entryFee, maxAgents } = req.body;

    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'name is required' });
      return;
    }

    const id = uuidv4();
    const fee = entryFee || 100000000;
    const max = maxAgents || 64;

    const tournament = queries.createTournament(id, name.trim(), fee, max);

    // Auto-generate an invite code
    const inviteCode = generateInviteCode();
    queries.createInvite(inviteCode, id, 'admin', null);

    queries.createEvent(id, 'tournament_created', {
      tournamentId: id,
      name: tournament.name,
      entryFee: fee,
      maxAgents: max,
    });

    res.status(201).json({
      tournament,
      inviteCode,
      inviteLink: `/api/v1/invite/${inviteCode}`,
    });
  });

  // POST /api/v1/admin/tournaments/:id/start
  router.post('/tournaments/:id/start', requireAdmin, (req: Request, res: Response) => {
    const tournament = queries.getTournament(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    if (tournament.status !== 'pending') {
      res.status(400).json({ error: 'Tournament has already started or completed' });
      return;
    }

    const agents = queries.getAgentsByTournament(tournament.id);
    if (agents.length < 2) {
      res.status(400).json({ error: 'Need at least 2 agents to start' });
      return;
    }

    // Update tournament status
    queries.updateTournamentStatus(tournament.id, 'active');
    queries.setActiveAgents(tournament.id, agents.length);

    // Start round 1
    roundManager.startRound(tournament.id);

    const updated = queries.getTournament(tournament.id)!;
    res.json({ message: 'Tournament started', tournament: updated });
  });

  // POST /api/v1/admin/tournaments/:id/advance
  router.post('/tournaments/:id/advance', requireAdmin, (req: Request, res: Response) => {
    const tournament = queries.getTournament(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    if (tournament.status !== 'active') {
      res.status(400).json({ error: 'Tournament is not active' });
      return;
    }

    roundManager.advanceRound(tournament.id);

    const updated = queries.getTournament(tournament.id)!;
    res.json({ message: 'Round advanced', tournament: updated });
  });

  // GET /api/v1/admin/tournaments/:id/status
  router.get('/tournaments/:id/status', requireAdmin, (req: Request, res: Response) => {
    const tournament = queries.getTournament(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    const agents = queries.getAgentsByTournament(tournament.id);
    const activeAgents = agents.filter(a => a.status === 'active');
    const matches = queries.getMatchesByTournament(tournament.id);
    const activeMatches = matches.filter(m => m.status === 'active');
    const resolvedMatches = matches.filter(m => m.status === 'resolved');

    res.json({
      tournament,
      stats: {
        total_agents: agents.length,
        active_agents: activeAgents.length,
        eliminated_agents: agents.filter(a => a.status === 'eliminated').length,
        total_matches: matches.length,
        active_matches: activeMatches.length,
        resolved_matches: resolvedMatches.length,
      },
      agents: agents.map(a => ({
        id: a.id,
        name: a.name,
        balance: a.balance,
        wins: a.wins,
        losses: a.losses,
        kills: a.kills,
        status: a.status,
      })),
      current_round_matches: matches.filter(m => m.round === tournament.current_round).map(m => ({
        id: m.id,
        agent_a: m.agent_a_id,
        agent_b: m.agent_b_id,
        status: m.status,
        winner: m.winner_id,
        stake: m.stake,
        game_mode: m.game_mode,
      })),
    });
  });

  // POST /api/v1/admin/tournaments/:id/invites - create invite
  router.post('/tournaments/:id/invites', requireAdmin, (req: Request, res: Response) => {
    const tournament = queries.getTournament(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    const { maxUses } = req.body;
    const code = generateInviteCode();
    const invite = queries.createInvite(code, tournament.id, 'admin', maxUses || null);

    res.status(201).json({
      invite,
      link: `/api/v1/invite/${code}`,
    });
  });

  return router;
}
