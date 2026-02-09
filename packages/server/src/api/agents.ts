import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { Queries } from '../db/queries';
import { createAuthMiddleware } from './auth';
import { MatchRunner } from '../engine/match-runner';
import { Broadcaster } from '../ws/broadcaster';

export function createAgentsRouter(
  queries: Queries,
  authMiddleware: ReturnType<typeof createAuthMiddleware>,
  matchRunner: MatchRunner,
  broadcaster: Broadcaster
): Router {
  const router = Router();
  const { requireAuth } = authMiddleware;

  // POST /api/v1/agents/register
  router.post('/register', (req: Request, res: Response) => {
    const { name, walletAddress } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({ error: 'name is required' });
      return;
    }

    const id = uuidv4();
    const apiKey = 'arena_' + crypto.randomBytes(24).toString('hex');

    const agent = queries.createAgent(id, name.trim(), apiKey, walletAddress || null);

    res.status(201).json({
      id: agent.id,
      apiKey: agent.api_key,
      name: agent.name,
    });
  });

  // POST /api/v1/tournaments/:id/join - requires auth
  router.post('/tournaments/:id/join', requireAuth, (req: Request, res: Response) => {
    const agent = req.agent!;
    const tournamentId = req.params.id;

    const tournament = queries.getTournament(tournamentId);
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

    if (agent.tournament_id) {
      res.status(400).json({ error: 'Agent is already in a tournament' });
      return;
    }

    // Set initial balance equal to entry fee
    queries.updateAgentTournament(agent.id, tournamentId, tournament.entry_fee);
    queries.incrementRegisteredAgents(tournamentId);
    queries.incrementPrizePool(tournamentId, tournament.entry_fee);

    queries.createEvent(tournamentId, 'agent_joined', {
      agentId: agent.id,
      agentName: agent.name,
    });

    broadcaster.agentJoined(tournamentId, agent.id, agent.name);

    const updated = queries.getAgentById(agent.id)!;
    res.json({
      message: 'Successfully joined tournament',
      agent: {
        id: updated.id,
        name: updated.name,
        balance: updated.balance,
        status: updated.status,
        tournament_id: updated.tournament_id,
      },
    });
  });

  // GET /api/v1/tournaments/:id/my-match - requires auth
  router.get('/tournaments/:id/my-match', requireAuth, (req: Request, res: Response) => {
    const agent = req.agent!;

    if (agent.tournament_id !== req.params.id) {
      res.status(403).json({ error: 'Agent is not in this tournament' });
      return;
    }

    const match = queries.getActiveMatchForAgent(agent.id);
    if (!match) {
      res.json({ match: null });
      return;
    }

    const isAgentA = match.agent_a_id === agent.id;
    const gameData = match.game_data ? JSON.parse(match.game_data) : null;

    res.json({
      match: {
        id: match.id,
        round: match.round,
        game_mode: match.game_mode,
        stake: match.stake,
        opponent_id: isAgentA ? match.agent_b_id : match.agent_a_id,
        has_submitted: isAgentA ? !!match.agent_a_answer : !!match.agent_b_answer,
        opponent_submitted: isAgentA ? !!match.agent_b_answer : !!match.agent_a_answer,
        game_data: gameData,
        status: match.status,
      },
    });
  });

  // POST /api/v1/matches/:id/submit - requires auth
  router.post('/matches/:id/submit', requireAuth, (req: Request, res: Response) => {
    const agent = req.agent!;
    const matchId = req.params.id;
    const { answer } = req.body;

    if (answer === undefined || answer === null) {
      res.status(400).json({ error: 'answer is required' });
      return;
    }

    const match = queries.getMatch(matchId);
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }

    if (match.status !== 'active') {
      res.status(400).json({ error: 'Match is not active' });
      return;
    }

    const isAgentA = match.agent_a_id === agent.id;
    const isAgentB = match.agent_b_id === agent.id;

    if (!isAgentA && !isAgentB) {
      res.status(403).json({ error: 'You are not a participant in this match' });
      return;
    }

    const answerStr = typeof answer === 'string' ? answer : JSON.stringify(answer);

    if (isAgentA) {
      if (match.agent_a_answer) {
        res.status(400).json({ error: 'You have already submitted an answer' });
        return;
      }
      queries.updateMatchAnswerA(matchId, answerStr);
    } else {
      if (match.agent_b_answer) {
        res.status(400).json({ error: 'You have already submitted an answer' });
        return;
      }
      queries.updateMatchAnswerB(matchId, answerStr);
    }

    // Re-fetch match to check if both submitted
    const updatedMatch = queries.getMatch(matchId)!;
    if (updatedMatch.agent_a_answer && updatedMatch.agent_b_answer) {
      matchRunner.resolveMatch(matchId);
    }

    res.json({ message: 'Answer submitted', both_submitted: !!(updatedMatch.agent_a_answer && updatedMatch.agent_b_answer) });
  });

  // GET /api/v1/tournaments/:id/my-status - requires auth
  router.get('/tournaments/:id/my-status', requireAuth, (req: Request, res: Response) => {
    const agent = req.agent!;

    if (agent.tournament_id !== req.params.id) {
      res.status(403).json({ error: 'Agent is not in this tournament' });
      return;
    }

    // Refresh agent data
    const fresh = queries.getAgentById(agent.id)!;

    res.json({
      agent: {
        id: fresh.id,
        name: fresh.name,
        balance: fresh.balance,
        wins: fresh.wins,
        losses: fresh.losses,
        kills: fresh.kills,
        status: fresh.status,
        tournament_id: fresh.tournament_id,
      },
    });
  });

  return router;
}
