import { Router, Request, Response } from 'express';
import { Queries } from '../db/queries';

export function createTournamentsRouter(queries: Queries): Router {
  const router = Router();

  // GET /api/v1/tournaments - list all tournaments
  router.get('/', (_req: Request, res: Response) => {
    const tournaments = queries.listTournaments();
    res.json({ tournaments });
  });

  // GET /api/v1/tournaments/:id - get single tournament
  router.get('/:id', (req: Request, res: Response) => {
    const tournament = queries.getTournament(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }
    res.json({ tournament });
  });

  // GET /api/v1/tournaments/:id/leaderboard
  router.get('/:id/leaderboard', (req: Request, res: Response) => {
    const tournament = queries.getTournament(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    const leaderboard = queries.getLeaderboard(req.params.id).map((agent, index) => ({
      rank: index + 1,
      id: agent.id,
      name: agent.name,
      balance: agent.balance,
      wins: agent.wins,
      losses: agent.losses,
      kills: agent.kills,
      status: agent.status,
    }));

    res.json({ tournament_id: req.params.id, leaderboard });
  });

  // GET /api/v1/tournaments/:id/feed - event feed
  router.get('/:id/feed', (req: Request, res: Response) => {
    const tournament = queries.getTournament(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }

    const afterId = req.query.after ? parseInt(req.query.after as string, 10) : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    let events;
    if (afterId !== undefined) {
      events = queries.getEventsAfterId(req.params.id, afterId, limit);
    } else {
      events = queries.getEvents(req.params.id, limit);
    }

    const parsed = events.map(e => ({
      id: e.id,
      type: e.type,
      data: JSON.parse(e.data),
      created_at: e.created_at,
    }));

    res.json({ events: parsed });
  });

  return router;
}
