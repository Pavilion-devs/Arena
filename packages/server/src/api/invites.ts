import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { Queries } from '../db/queries';
import { Broadcaster } from '../ws/broadcaster';

export function createInvitesRouter(queries: Queries, broadcaster: Broadcaster): Router {
  const router = Router();

  // GET /api/v1/invite/:code - validate invite
  router.get('/:code', (req: Request, res: Response) => {
    const invite = queries.getInvite(req.params.code);
    if (!invite) {
      res.status(404).json({ error: 'Invalid invite code' });
      return;
    }

    if (invite.max_uses !== null && invite.uses >= invite.max_uses) {
      res.status(410).json({ error: 'Invite has been fully used' });
      return;
    }

    const tournament = queries.getTournament(invite.tournament_id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    res.json({
      invite: {
        code: invite.code,
        tournament: {
          id: tournament.id,
          name: tournament.name,
          entry_fee: tournament.entry_fee,
          registered_agents: tournament.registered_agents,
          max_agents: tournament.max_agents,
          status: tournament.status,
        },
        uses: invite.uses,
        max_uses: invite.max_uses,
      },
    });
  });

  // POST /api/v1/invite/:code/claim - register via invite
  router.post('/:code/claim', (req: Request, res: Response) => {
    const invite = queries.getInvite(req.params.code);
    if (!invite) {
      res.status(404).json({ error: 'Invalid invite code' });
      return;
    }

    if (invite.max_uses !== null && invite.uses >= invite.max_uses) {
      res.status(410).json({ error: 'Invite has been fully used' });
      return;
    }

    const tournament = queries.getTournament(invite.tournament_id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    if (tournament.status !== 'pending') {
      res.status(400).json({ error: 'Tournament is not accepting registrations' });
      return;
    }

    if (tournament.registered_agents >= tournament.max_agents) {
      res.status(400).json({ error: 'Tournament is full' });
      return;
    }

    const { name, walletAddress } = req.body;
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({ error: 'name is required' });
      return;
    }

    const id = uuidv4();
    const apiKey = 'arena_' + crypto.randomBytes(24).toString('hex');

    queries.createAgent(id, name.trim(), apiKey, walletAddress || null);
    queries.updateAgentTournament(id, tournament.id, tournament.entry_fee);
    queries.incrementRegisteredAgents(tournament.id);
    queries.incrementPrizePool(tournament.id, tournament.entry_fee);
    queries.incrementInviteUses(req.params.code);

    queries.createEvent(tournament.id, 'agent_joined', {
      agentId: id,
      agentName: name.trim(),
      viaInvite: true,
    });

    broadcaster.agentJoined(tournament.id, id, name.trim());

    const agent = queries.getAgentById(id)!;

    res.status(201).json({
      id: agent.id,
      apiKey: agent.api_key,
      name: agent.name,
      balance: agent.balance,
      tournament_id: agent.tournament_id,
    });
  });

  return router;
}
