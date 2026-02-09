export interface Tournament {
  id: string;
  name: string;
  entryFee: number;
  prizePool: number;
  maxAgents: number;
  registeredAgents: number;
  activeAgents: number;
  currentRound: number;
  status: 'pending' | 'active' | 'completed';
  championId?: string;
  createdAt: string;
  startedAt?: string;
}

export interface Agent {
  id: string;
  name: string;
  balance: number;
  wins: number;
  losses: number;
  kills: number;
  status: 'registered' | 'active' | 'eliminated' | 'champion';
  tournamentId: string;
}

export interface Match {
  id: string;
  tournamentId: string;
  round: number;
  agentA: Agent;
  agentB: Agent;
  winnerId?: string;
  loserId?: string;
  stake: number;
  gameMode: 'knowledge' | 'strategy' | 'trading';
  status: 'pending' | 'active' | 'resolved' | 'timeout';
  gameData?: any;
  createdAt: string;
  resolvedAt?: string;
}

export interface GameEvent {
  id: number;
  tournamentId: string;
  type: string;
  data: any;
  createdAt: string;
}

export interface BalanceSnapshot {
  round: number;
  balance: number;
}
