import { Request, Response, NextFunction } from 'express';
import { Queries, Agent } from '../db/queries';
import { config } from '../config';

declare global {
  namespace Express {
    interface Request {
      agent?: Agent;
    }
  }
}

export function createAuthMiddleware(queries: Queries) {
  function requireAuth(req: Request, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization header. Use Bearer <api_key>' });
      return;
    }

    const apiKey = authHeader.slice(7);
    const agent = queries.getAgentByApiKey(apiKey);
    if (!agent) {
      res.status(401).json({ error: 'Invalid API key' });
      return;
    }

    req.agent = agent;
    next();
  }

  function requireAdmin(req: Request, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const key = authHeader.slice(7);
    if (key !== config.ADMIN_KEY) {
      res.status(403).json({ error: 'Invalid admin key' });
      return;
    }

    next();
  }

  return { requireAuth, requireAdmin };
}
