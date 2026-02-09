import { Agent, Queries } from '../db/queries';
import { Broadcaster } from '../ws/broadcaster';

/**
 * Check if an agent should be eliminated (balance <= 0)
 */
export function checkElimination(agent: Agent): boolean {
  return agent.balance <= 0;
}

/**
 * Eliminate an agent from the tournament
 */
export function eliminateAgent(
  agentId: string,
  tournamentId: string,
  queries: Queries,
  broadcaster: Broadcaster,
  killerAgentId?: string
): void {
  queries.updateAgentStatus(agentId, 'eliminated');
  queries.decrementActiveAgents(tournamentId);

  if (killerAgentId) {
    queries.incrementAgentKills(killerAgentId);
  }

  const agent = queries.getAgentById(agentId)!;

  queries.createEvent(tournamentId, 'agent_eliminated', {
    agentId: agent.id,
    agentName: agent.name,
    eliminatedBy: killerAgentId || null,
    finalBalance: agent.balance,
  });

  broadcaster.agentEliminated(tournamentId, agent.id, agent.name, killerAgentId || null);
}
