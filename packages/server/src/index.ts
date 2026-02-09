import express from 'express';
import cors from 'cors';
import http from 'http';
import { config } from './config';
import { initDatabase } from './db/schema';
import { Queries } from './db/queries';
import { createApiRouter } from './api/routes';
import { MatchRunner } from './engine/match-runner';
import { RoundManager } from './engine/round-manager';
import { Broadcaster } from './ws/broadcaster';
import { WsServer } from './ws/server';
import { initSolanaClient } from './solana/client';

function main(): void {
  console.log('='.repeat(50));
  console.log('  ARENA Tournament Server');
  console.log('='.repeat(50));

  // 1. Init database
  console.log(`[DB] Initializing database at ${config.DATABASE_PATH}`);
  const db = initDatabase(config.DATABASE_PATH);
  const queries = new Queries(db);
  console.log('[DB] Database initialized');

  // 2. Init Solana client (mock mode)
  initSolanaClient(config.SOLANA_RPC);

  // 3. Create broadcaster (WS server attached later)
  const broadcaster = new Broadcaster();

  // 4. Create engine components
  const matchRunner = new MatchRunner(queries, broadcaster);
  const roundManager = new RoundManager(queries, matchRunner, broadcaster);

  // 5. Create Express app
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Request logging
  app.use((req, _res, next) => {
    console.log(`[HTTP] ${req.method} ${req.path}`);
    next();
  });

  // Mount API routes
  const apiRouter = createApiRouter(queries, matchRunner, roundManager, broadcaster);
  app.use('/api/v1', apiRouter);

  // Root endpoint
  app.get('/', (_req, res) => {
    res.json({
      name: 'ARENA Tournament Server',
      version: '1.0.0',
      endpoints: {
        health: '/api/v1/health',
        tournaments: '/api/v1/tournaments',
        register: '/api/v1/agents/register',
        admin: '/api/v1/admin/tournaments',
        ws: `ws://localhost:${config.PORT}/ws?tournamentId=<id>`,
      },
    });
  });

  // Error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[ERROR]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  // 6. Create HTTP server
  const server = http.createServer(app);

  // 7. Attach WebSocket server
  const wsServer = new WsServer(server);
  broadcaster.setWsServer(wsServer);
  console.log('[WS] WebSocket server attached');

  // 8. Listen
  server.listen(config.PORT, () => {
    console.log('');
    console.log(`[SERVER] ARENA server listening on port ${config.PORT}`);
    console.log(`[SERVER] HTTP:  http://localhost:${config.PORT}`);
    console.log(`[SERVER] WS:    ws://localhost:${config.PORT}/ws`);
    console.log(`[SERVER] Admin: Use Bearer ${config.ADMIN_KEY} for admin endpoints`);
    console.log('');
    console.log('Ready to accept agents.');
    console.log('='.repeat(50));
  });

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n[SERVER] Shutting down...');
    db.close();
    server.close();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\n[SERVER] Shutting down...');
    db.close();
    server.close();
    process.exit(0);
  });
}

main();
