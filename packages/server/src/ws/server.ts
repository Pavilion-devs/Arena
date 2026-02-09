import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { URL } from 'url';

interface TournamentConnection {
  ws: WebSocket;
  tournamentId: string;
}

export class WsServer {
  private wss: WebSocketServer;
  private connections: TournamentConnection[] = [];

  constructor(server: HttpServer) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocket, req) => {
      let tournamentId = 'global';

      // Extract tournamentId from query params
      try {
        const url = new URL(req.url || '', `http://${req.headers.host}`);
        tournamentId = url.searchParams.get('tournamentId') || 'global';
      } catch {
        // Use default
      }

      const conn: TournamentConnection = { ws, tournamentId };
      this.connections.push(conn);

      console.log(`[WS] Client connected to tournament: ${tournamentId} (total: ${this.connections.length})`);

      ws.on('close', () => {
        this.connections = this.connections.filter(c => c.ws !== ws);
        console.log(`[WS] Client disconnected (total: ${this.connections.length})`);
      });

      ws.on('error', (err) => {
        console.error(`[WS] Error:`, err.message);
      });

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connected',
        tournamentId,
        timestamp: new Date().toISOString(),
      }));
    });
  }

  /**
   * Broadcast an event to all clients subscribed to a tournament
   */
  broadcastToTournament(tournamentId: string, event: object): void {
    const message = JSON.stringify(event);
    let sent = 0;

    for (const conn of this.connections) {
      if ((conn.tournamentId === tournamentId || conn.tournamentId === 'global') && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(message);
        sent++;
      }
    }

    if (sent > 0) {
      console.log(`[WS] Broadcast to ${sent} clients for tournament ${tournamentId}`);
    }
  }

  /**
   * Broadcast to all connected clients
   */
  broadcastAll(event: object): void {
    const message = JSON.stringify(event);
    for (const conn of this.connections) {
      if (conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(message);
      }
    }
  }

  getConnectionCount(): number {
    return this.connections.length;
  }
}
