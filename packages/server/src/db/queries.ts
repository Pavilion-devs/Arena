import Database from 'better-sqlite3';

export interface Tournament {
  id: string;
  name: string;
  entry_fee: number;
  prize_pool: number;
  max_agents: number;
  registered_agents: number;
  active_agents: number;
  current_round: number;
  status: string;
  champion_id: string | null;
  solana_tournament_id: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface Agent {
  id: string;
  name: string;
  api_key: string;
  wallet_address: string | null;
  tournament_id: string | null;
  balance: number;
  wins: number;
  losses: number;
  kills: number;
  status: string;
  invite_code: string | null;
  created_at: string;
}

export interface Match {
  id: string;
  tournament_id: string;
  round: number;
  agent_a_id: string;
  agent_b_id: string;
  winner_id: string | null;
  loser_id: string | null;
  stake: number;
  game_mode: string;
  game_data: string | null;
  agent_a_answer: string | null;
  agent_b_answer: string | null;
  status: string;
  created_at: string;
  resolved_at: string | null;
  solana_match_id: string | null;
}

export interface Invite {
  code: string;
  tournament_id: string;
  created_by: string | null;
  uses: number;
  max_uses: number | null;
  created_at: string;
}

export interface GameEvent {
  id: number;
  tournament_id: string;
  type: string;
  data: string;
  created_at: string;
}

export class Queries {
  private db: Database.Database;

  // Prepared statements
  private stmts: {
    createTournament: Database.Statement;
    getTournament: Database.Statement;
    listTournaments: Database.Statement;
    updateTournamentStatus: Database.Statement;
    updateTournamentChampion: Database.Statement;
    incrementRegistered: Database.Statement;
    setActiveAgents: Database.Statement;
    incrementPrizePool: Database.Statement;
    updateTournamentRound: Database.Statement;
    decrementActiveAgents: Database.Statement;

    createAgent: Database.Statement;
    getAgentByApiKey: Database.Statement;
    getAgentById: Database.Statement;
    getAgentsByTournament: Database.Statement;
    getActiveAgentsByTournament: Database.Statement;
    updateAgentTournament: Database.Statement;
    updateAgentBalance: Database.Statement;
    updateAgentStatus: Database.Statement;
    updateAgentWins: Database.Statement;
    updateAgentLosses: Database.Statement;
    updateAgentKills: Database.Statement;

    createMatch: Database.Statement;
    getMatch: Database.Statement;
    getActiveMatchForAgent: Database.Statement;
    getMatchesByTournament: Database.Statement;
    getMatchesByRound: Database.Statement;
    updateMatchAnswerA: Database.Statement;
    updateMatchAnswerB: Database.Statement;
    resolveMatch: Database.Statement;
    updateMatchStatus: Database.Statement;

    getLeaderboard: Database.Statement;
    getMatchesByAgent: Database.Statement;

    createEvent: Database.Statement;
    getEvents: Database.Statement;
    getEventsAfterId: Database.Statement;

    createInvite: Database.Statement;
    getInvite: Database.Statement;
    incrementInviteUses: Database.Statement;
  };

  constructor(db: Database.Database) {
    this.db = db;
    this.stmts = {
      createTournament: db.prepare(`
        INSERT INTO tournaments (id, name, entry_fee, max_agents, status)
        VALUES (?, ?, ?, ?, 'pending')
      `),
      getTournament: db.prepare(`SELECT * FROM tournaments WHERE id = ?`),
      listTournaments: db.prepare(`SELECT * FROM tournaments ORDER BY created_at DESC`),
      updateTournamentStatus: db.prepare(`UPDATE tournaments SET status = ? WHERE id = ?`),
      updateTournamentChampion: db.prepare(`UPDATE tournaments SET champion_id = ?, status = 'completed', completed_at = datetime('now') WHERE id = ?`),
      incrementRegistered: db.prepare(`UPDATE tournaments SET registered_agents = registered_agents + 1 WHERE id = ?`),
      setActiveAgents: db.prepare(`UPDATE tournaments SET active_agents = ? WHERE id = ?`),
      incrementPrizePool: db.prepare(`UPDATE tournaments SET prize_pool = prize_pool + ? WHERE id = ?`),
      updateTournamentRound: db.prepare(`UPDATE tournaments SET current_round = ?, started_at = COALESCE(started_at, datetime('now')) WHERE id = ?`),
      decrementActiveAgents: db.prepare(`UPDATE tournaments SET active_agents = active_agents - 1 WHERE id = ?`),

      createAgent: db.prepare(`
        INSERT INTO agents (id, name, api_key, wallet_address)
        VALUES (?, ?, ?, ?)
      `),
      getAgentByApiKey: db.prepare(`SELECT * FROM agents WHERE api_key = ?`),
      getAgentById: db.prepare(`SELECT * FROM agents WHERE id = ?`),
      getAgentsByTournament: db.prepare(`SELECT * FROM agents WHERE tournament_id = ?`),
      getActiveAgentsByTournament: db.prepare(`SELECT * FROM agents WHERE tournament_id = ? AND status = 'active'`),
      updateAgentTournament: db.prepare(`UPDATE agents SET tournament_id = ?, balance = ?, status = 'active' WHERE id = ?`),
      updateAgentBalance: db.prepare(`UPDATE agents SET balance = ? WHERE id = ?`),
      updateAgentStatus: db.prepare(`UPDATE agents SET status = ? WHERE id = ?`),
      updateAgentWins: db.prepare(`UPDATE agents SET wins = wins + 1 WHERE id = ?`),
      updateAgentLosses: db.prepare(`UPDATE agents SET losses = losses + 1 WHERE id = ?`),
      updateAgentKills: db.prepare(`UPDATE agents SET kills = kills + 1 WHERE id = ?`),

      createMatch: db.prepare(`
        INSERT INTO matches (id, tournament_id, round, agent_a_id, agent_b_id, stake, game_mode, game_data, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `),
      getMatch: db.prepare(`SELECT * FROM matches WHERE id = ?`),
      getActiveMatchForAgent: db.prepare(`
        SELECT * FROM matches
        WHERE (agent_a_id = ? OR agent_b_id = ?)
        AND status = 'active'
        LIMIT 1
      `),
      getMatchesByTournament: db.prepare(`SELECT * FROM matches WHERE tournament_id = ? ORDER BY round, created_at`),
      getMatchesByRound: db.prepare(`SELECT * FROM matches WHERE tournament_id = ? AND round = ?`),
      updateMatchAnswerA: db.prepare(`UPDATE matches SET agent_a_answer = ? WHERE id = ?`),
      updateMatchAnswerB: db.prepare(`UPDATE matches SET agent_b_answer = ? WHERE id = ?`),
      resolveMatch: db.prepare(`
        UPDATE matches SET winner_id = ?, loser_id = ?, status = 'resolved', resolved_at = datetime('now')
        WHERE id = ?
      `),
      updateMatchStatus: db.prepare(`UPDATE matches SET status = ? WHERE id = ?`),

      getLeaderboard: db.prepare(`
        SELECT * FROM agents WHERE tournament_id = ?
        ORDER BY balance DESC, wins DESC
      `),
      getMatchesByAgent: db.prepare(`
        SELECT * FROM matches WHERE agent_a_id = ? OR agent_b_id = ?
        ORDER BY round DESC, created_at DESC
      `),

      createEvent: db.prepare(`
        INSERT INTO events (tournament_id, type, data) VALUES (?, ?, ?)
      `),
      getEvents: db.prepare(`
        SELECT * FROM events WHERE tournament_id = ? ORDER BY id DESC LIMIT ?
      `),
      getEventsAfterId: db.prepare(`
        SELECT * FROM events WHERE tournament_id = ? AND id > ? ORDER BY id ASC LIMIT ?
      `),

      createInvite: db.prepare(`
        INSERT INTO invites (code, tournament_id, created_by, max_uses) VALUES (?, ?, ?, ?)
      `),
      getInvite: db.prepare(`SELECT * FROM invites WHERE code = ?`),
      incrementInviteUses: db.prepare(`UPDATE invites SET uses = uses + 1 WHERE code = ?`),
    };
  }

  // Tournament CRUD
  createTournament(id: string, name: string, entryFee: number, maxAgents: number): Tournament {
    this.stmts.createTournament.run(id, name, entryFee, maxAgents);
    return this.getTournament(id)!;
  }

  getTournament(id: string): Tournament | undefined {
    return this.stmts.getTournament.get(id) as Tournament | undefined;
  }

  listTournaments(): Tournament[] {
    return this.stmts.listTournaments.all() as Tournament[];
  }

  updateTournamentStatus(id: string, status: string): void {
    this.stmts.updateTournamentStatus.run(status, id);
  }

  updateTournamentChampion(id: string, championId: string): void {
    this.stmts.updateTournamentChampion.run(championId, id);
  }

  incrementRegisteredAgents(id: string): void {
    this.stmts.incrementRegistered.run(id);
  }

  setActiveAgents(id: string, count: number): void {
    this.stmts.setActiveAgents.run(count, id);
  }

  incrementPrizePool(id: string, amount: number): void {
    this.stmts.incrementPrizePool.run(amount, id);
  }

  updateTournamentRound(id: string, round: number): void {
    this.stmts.updateTournamentRound.run(round, id);
  }

  decrementActiveAgents(id: string): void {
    this.stmts.decrementActiveAgents.run(id);
  }

  // Agent CRUD
  createAgent(id: string, name: string, apiKey: string, walletAddress: string | null): Agent {
    this.stmts.createAgent.run(id, name, apiKey, walletAddress);
    return this.getAgentById(id)!;
  }

  getAgentByApiKey(apiKey: string): Agent | undefined {
    return this.stmts.getAgentByApiKey.get(apiKey) as Agent | undefined;
  }

  getAgentById(id: string): Agent | undefined {
    return this.stmts.getAgentById.get(id) as Agent | undefined;
  }

  getAgentsByTournament(tournamentId: string): Agent[] {
    return this.stmts.getAgentsByTournament.all(tournamentId) as Agent[];
  }

  getActiveAgentsByTournament(tournamentId: string): Agent[] {
    return this.stmts.getActiveAgentsByTournament.all(tournamentId) as Agent[];
  }

  updateAgentTournament(agentId: string, tournamentId: string, balance: number): void {
    this.stmts.updateAgentTournament.run(tournamentId, balance, agentId);
  }

  updateAgentBalance(agentId: string, balance: number): void {
    this.stmts.updateAgentBalance.run(balance, agentId);
  }

  updateAgentStatus(agentId: string, status: string): void {
    this.stmts.updateAgentStatus.run(status, agentId);
  }

  incrementAgentWins(agentId: string): void {
    this.stmts.updateAgentWins.run(agentId);
  }

  incrementAgentLosses(agentId: string): void {
    this.stmts.updateAgentLosses.run(agentId);
  }

  incrementAgentKills(agentId: string): void {
    this.stmts.updateAgentKills.run(agentId);
  }

  // Match CRUD
  createMatch(
    id: string, tournamentId: string, round: number,
    agentAId: string, agentBId: string, stake: number,
    gameMode: string, gameData: string | null
  ): Match {
    this.stmts.createMatch.run(id, tournamentId, round, agentAId, agentBId, stake, gameMode, gameData);
    return this.getMatch(id)!;
  }

  getMatch(id: string): Match | undefined {
    return this.stmts.getMatch.get(id) as Match | undefined;
  }

  getActiveMatchForAgent(agentId: string): Match | undefined {
    return this.stmts.getActiveMatchForAgent.get(agentId, agentId) as Match | undefined;
  }

  getMatchesByTournament(tournamentId: string): Match[] {
    return this.stmts.getMatchesByTournament.all(tournamentId) as Match[];
  }

  getMatchesByRound(tournamentId: string, round: number): Match[] {
    return this.stmts.getMatchesByRound.all(tournamentId, round) as Match[];
  }

  updateMatchAnswerA(matchId: string, answer: string): void {
    this.stmts.updateMatchAnswerA.run(answer, matchId);
  }

  updateMatchAnswerB(matchId: string, answer: string): void {
    this.stmts.updateMatchAnswerB.run(answer, matchId);
  }

  resolveMatch(matchId: string, winnerId: string | null, loserId: string | null): void {
    this.stmts.resolveMatch.run(winnerId, loserId, matchId);
  }

  updateMatchStatus(matchId: string, status: string): void {
    this.stmts.updateMatchStatus.run(status, matchId);
  }

  // Leaderboard
  getLeaderboard(tournamentId: string): Agent[] {
    return this.stmts.getLeaderboard.all(tournamentId) as Agent[];
  }

  getMatchesByAgent(agentId: string): Match[] {
    return this.stmts.getMatchesByAgent.all(agentId, agentId) as Match[];
  }

  // Events
  createEvent(tournamentId: string, type: string, data: object): GameEvent {
    const json = JSON.stringify(data);
    const result = this.stmts.createEvent.run(tournamentId, type, json);
    return {
      id: Number(result.lastInsertRowid),
      tournament_id: tournamentId,
      type,
      data: json,
      created_at: new Date().toISOString(),
    };
  }

  getEvents(tournamentId: string, limit: number = 50): GameEvent[] {
    return this.stmts.getEvents.all(tournamentId, limit) as GameEvent[];
  }

  getEventsAfterId(tournamentId: string, afterId: number, limit: number = 50): GameEvent[] {
    return this.stmts.getEventsAfterId.all(tournamentId, afterId, limit) as GameEvent[];
  }

  // Invites
  createInvite(code: string, tournamentId: string, createdBy: string | null, maxUses: number | null): Invite {
    this.stmts.createInvite.run(code, tournamentId, createdBy, maxUses);
    return this.getInvite(code)!;
  }

  getInvite(code: string): Invite | undefined {
    return this.stmts.getInvite.get(code) as Invite | undefined;
  }

  incrementInviteUses(code: string): void {
    this.stmts.incrementInviteUses.run(code);
  }
}
