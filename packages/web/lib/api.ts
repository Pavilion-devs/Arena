import { Tournament, Agent, Match, GameEvent } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

function mapTournament(t: any): Tournament {
  return {
    id: t.id,
    name: t.name,
    entryFee: t.entry_fee ?? t.entryFee ?? 0,
    prizePool: t.prize_pool ?? t.prizePool ?? 0,
    maxAgents: t.max_agents ?? t.maxAgents ?? 0,
    registeredAgents: t.registered_agents ?? t.registeredAgents ?? 0,
    activeAgents: t.active_agents ?? t.activeAgents ?? 0,
    currentRound: t.current_round ?? t.currentRound ?? 0,
    status: t.status,
    championId: t.champion_id ?? t.championId,
    createdAt: t.created_at ?? t.createdAt ?? '',
    startedAt: t.started_at ?? t.startedAt,
  };
}

function mapAgent(a: any): Agent {
  return {
    id: a.id,
    name: a.name,
    balance: a.balance ?? 0,
    wins: a.wins ?? 0,
    losses: a.losses ?? 0,
    kills: a.kills ?? 0,
    status: a.status ?? 'active',
    tournamentId: a.tournament_id ?? a.tournamentId ?? '',
  };
}

function mapMatch(m: any): Match {
  return {
    id: m.id,
    tournamentId: m.tournament_id ?? m.tournamentId ?? '',
    round: m.round ?? 0,
    agentA: mapAgent(m.agent_a ?? m.agentA ?? {}),
    agentB: mapAgent(m.agent_b ?? m.agentB ?? {}),
    winnerId: m.winner_id ?? m.winnerId,
    loserId: m.loser_id ?? m.loserId,
    stake: m.stake ?? 0,
    gameMode: m.game_mode ?? m.gameMode ?? 'knowledge',
    status: m.status ?? 'active',
    gameData: m.game_data ?? m.gameData,
    createdAt: m.created_at ?? m.createdAt ?? '',
    resolvedAt: m.resolved_at ?? m.resolvedAt,
  };
}

function mapEvent(e: any): GameEvent {
  return {
    id: e.id,
    tournamentId: e.tournament_id ?? e.tournamentId ?? '',
    type: e.type,
    data: typeof e.data === 'string' ? JSON.parse(e.data) : e.data,
    createdAt: e.created_at ?? e.createdAt ?? '',
  };
}

export async function fetchTournaments(): Promise<Tournament[]> {
  const data = await fetchJSON<any>('/api/v1/tournaments');
  const list = data.tournaments ?? data ?? [];
  return Array.isArray(list) ? list.map(mapTournament) : [];
}

export async function fetchTournament(id: string): Promise<Tournament> {
  const data = await fetchJSON<any>(`/api/v1/tournaments/${id}`);
  return mapTournament(data.tournament ?? data);
}

export async function fetchLeaderboard(tournamentId: string): Promise<Agent[]> {
  const data = await fetchJSON<any>(`/api/v1/tournaments/${tournamentId}/leaderboard`);
  const list = data.leaderboard ?? data ?? [];
  return Array.isArray(list) ? list.map(mapAgent) : [];
}

export async function fetchEvents(
  tournamentId: string,
  afterId?: number
): Promise<GameEvent[]> {
  const query = afterId ? `?after=${afterId}` : '';
  const data = await fetchJSON<any>(`/api/v1/tournaments/${tournamentId}/feed${query}`);
  const list = data.events ?? data ?? [];
  return Array.isArray(list) ? list.map(mapEvent) : [];
}

export async function fetchAgent(agentId: string): Promise<Agent> {
  const data = await fetchJSON<any>(`/api/v1/agents/${agentId}`);
  return mapAgent(data.agent ?? data);
}

export async function fetchAgentMatches(agentId: string): Promise<Match[]> {
  const data = await fetchJSON<any>(`/api/v1/agents/${agentId}/matches`);
  const list = data.matches ?? data ?? [];
  return Array.isArray(list) ? list.map(mapMatch) : [];
}

export async function fetchMatch(matchId: string): Promise<Match> {
  const data = await fetchJSON<any>(`/api/v1/matches/${matchId}`);
  return mapMatch(data.match ?? data);
}

export async function validateInvite(
  code: string
): Promise<{ valid: boolean; tournament: Tournament }> {
  const data = await fetchJSON<any>(`/api/v1/invite/${code}`);
  return {
    valid: data.valid,
    tournament: mapTournament(data.tournament ?? {}),
  };
}
