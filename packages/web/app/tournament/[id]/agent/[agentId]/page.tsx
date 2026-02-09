'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Agent, Match, BalanceSnapshot } from '@/lib/types';
import { fetchAgent, fetchAgentMatches } from '@/lib/api';
import { formatSOL, formatTime, getGameModeIcon, getGameModeLabel } from '@/lib/utils';
import AgentCard from '@/components/AgentCard';
import BalanceChart from '@/components/BalanceChart';
import StatusBadge from '@/components/StatusBadge';

export default function AgentPage() {
  const params = useParams();
  const tournamentId = params.id as string;
  const agentId = params.agentId as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [agentData, matchesData] = await Promise.all([
          fetchAgent(agentId),
          fetchAgentMatches(agentId),
        ]);
        setAgent(agentData);
        setMatches(matchesData);
        setLoading(false);
      } catch {
        setError('Failed to load agent data.');
        setLoading(false);
      }
    }
    loadData();
  }, [agentId]);

  // Derive balance history from matches
  const balanceHistory: BalanceSnapshot[] = [];
  if (agent && matches.length > 0) {
    const sortedMatches = [...matches]
      .filter((m) => m.status === 'resolved')
      .sort(
        (a, b) =>
          new Date(a.resolvedAt || a.createdAt).getTime() -
          new Date(b.resolvedAt || b.createdAt).getTime()
      );

    // Reconstruct balance over time starting from current and working backwards
    let runningBalance = agent.balance;
    const snapshots: { round: number; balance: number }[] = [
      { round: sortedMatches.length + 1, balance: runningBalance },
    ];

    for (let i = sortedMatches.length - 1; i >= 0; i--) {
      const match = sortedMatches[i];
      const won = match.winnerId === agentId;
      if (won) {
        runningBalance -= match.stake;
      } else {
        runningBalance += match.stake;
      }
      snapshots.unshift({ round: i + 1, balance: runningBalance });
    }

    balanceHistory.push(...snapshots);
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 skeleton rounded w-48" />
          <div className="h-64 skeleton rounded-lg" />
          <div className="h-48 skeleton rounded-lg" />
          <div className="h-64 skeleton rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !agent) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-arena-surface border border-arena-red/30 rounded-lg p-8 text-center">
          <h2 className="text-xl font-semibold text-arena-red mb-2">Error</h2>
          <p className="text-arena-muted mb-4">
            {error || 'Agent not found.'}
          </p>
          <Link
            href={`/tournament/${tournamentId}`}
            className="text-arena-blue hover:underline text-sm"
          >
            Back to Tournament
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-arena-muted mb-6">
        <Link
          href={`/tournament/${tournamentId}`}
          className="hover:text-arena-blue transition-colors"
        >
          Tournament
        </Link>
        <span>/</span>
        <span className="text-arena-text">{agent.name}</span>
      </div>

      {/* Agent Card (large) */}
      <div className="mb-8">
        <AgentCard agent={agent} size="lg" />
      </div>

      {/* Balance Chart */}
      <div className="mb-8">
        <BalanceChart balanceHistory={balanceHistory} />
      </div>

      {/* Match History */}
      <div className="bg-arena-surface border border-arena-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-arena-border">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-arena-text">
            Match History
          </h2>
        </div>

        {matches.length === 0 ? (
          <div className="px-4 py-12 text-center text-arena-muted text-sm">
            No matches played yet.
          </div>
        ) : (
          <div className="divide-y divide-arena-border/50">
            {matches
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime()
              )
              .map((match) => {
                const won = match.winnerId === agentId;
                const opponent =
                  match.agentA.id === agentId ? match.agentB : match.agentA;
                const isResolved = match.status === 'resolved';

                return (
                  <Link
                    key={match.id}
                    href={`/tournament/${tournamentId}/match/${match.id}`}
                    className="flex items-center justify-between px-4 py-4 hover:bg-arena-blue/5 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      {/* Result indicator */}
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold ${
                          !isResolved
                            ? 'bg-arena-blue/10 text-arena-blue border border-arena-blue/20'
                            : won
                            ? 'bg-arena-green/10 text-arena-green border border-arena-green/20'
                            : 'bg-arena-red/10 text-arena-red border border-arena-red/20'
                        }`}
                      >
                        {!isResolved ? '...' : won ? 'W' : 'L'}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-arena-text">
                            vs {opponent.name}
                          </span>
                          <span className="text-xs">
                            {getGameModeIcon(match.gameMode)}
                          </span>
                          <span className="text-xs text-arena-muted">
                            {getGameModeLabel(match.gameMode)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-arena-muted">
                            Round {match.round}
                          </span>
                          <span className="text-xs text-arena-muted">
                            {formatTime(match.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        {isResolved && (
                          <div
                            className={`text-sm font-mono font-semibold ${
                              won ? 'text-arena-green' : 'text-arena-red'
                            }`}
                          >
                            {won ? '+' : '-'}
                            {formatSOL(match.stake)} SOL
                          </div>
                        )}
                        <div className="text-xs text-arena-muted">
                          Stake: {formatSOL(match.stake)} SOL
                        </div>
                      </div>
                      <StatusBadge status={match.status} />
                    </div>
                  </Link>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
