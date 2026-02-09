import { Agent } from '../db/queries';

export interface Pairing {
  agentA: Agent;
  agentB: Agent;
}

export interface ByeResult {
  agent: Agent;
}

export interface PairingResult {
  pairings: Pairing[];
  bye: ByeResult | null;
}

/**
 * Swiss-style pairing: sorts agents by balance (closest balances paired).
 * If odd number of agents, the lowest-balance agent gets a bye (automatic win).
 */
export function pairAgents(agents: Agent[]): PairingResult {
  if (agents.length < 2) {
    return { pairings: [], bye: agents.length === 1 ? { agent: agents[0] } : null };
  }

  // Sort by balance descending
  const sorted = [...agents].sort((a, b) => b.balance - a.balance);

  let bye: ByeResult | null = null;

  // If odd number, last agent (lowest balance) gets a bye
  const toPair = [...sorted];
  if (toPair.length % 2 !== 0) {
    const byeAgent = toPair.pop()!;
    bye = { agent: byeAgent };
  }

  // Pair adjacent agents (closest in balance)
  const pairings: Pairing[] = [];
  for (let i = 0; i < toPair.length; i += 2) {
    pairings.push({
      agentA: toPair[i],
      agentB: toPair[i + 1],
    });
  }

  return { pairings, bye };
}
