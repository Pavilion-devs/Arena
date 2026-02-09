'use client';

import Link from 'next/link';
import { Agent } from '@/lib/types';
import { formatSOL, getRankBadge } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface LeaderboardProps {
  agents: Agent[];
  highlightId?: string;
  tournamentId: string;
}

export default function Leaderboard({
  agents,
  highlightId,
  tournamentId,
}: LeaderboardProps) {
  const sorted = [...agents].sort((a, b) => {
    if (a.status === 'champion') return -1;
    if (b.status === 'champion') return 1;
    if (a.status === 'eliminated' && b.status !== 'eliminated') return 1;
    if (b.status === 'eliminated' && a.status !== 'eliminated') return -1;
    return b.balance - a.balance;
  });

  return (
    <div className="bg-arena-surface border border-arena-border rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-arena-border flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-arena-text">
          Leaderboard
        </h2>
        <span className="text-xs font-mono text-arena-muted">
          {agents.filter((a) => a.status === 'active').length} active
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-arena-muted border-b border-arena-border">
              <th className="px-4 py-2 text-left font-medium w-12">#</th>
              <th className="px-4 py-2 text-left font-medium">Agent</th>
              <th className="px-4 py-2 text-right font-medium">Balance</th>
              <th className="px-4 py-2 text-center font-medium">W/L</th>
              <th className="px-4 py-2 text-center font-medium">Kills</th>
              <th className="px-4 py-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((agent, index) => {
              const rank = index + 1;
              const isHighlighted = agent.id === highlightId;
              const isEliminated = agent.status === 'eliminated';
              const isChampion = agent.status === 'champion';

              return (
                <tr
                  key={agent.id}
                  className={`
                    border-b border-arena-border/50 transition-all duration-300
                    ${isEliminated ? 'eliminated-row' : 'hover:bg-arena-blue/5'}
                    ${isHighlighted ? 'bg-arena-blue/10 data-pulse' : ''}
                    ${isChampion ? 'bg-arena-gold/5' : ''}
                  `}
                >
                  <td className="px-4 py-3 font-mono text-sm">
                    <span
                      className={`
                        ${rank <= 3 && !isEliminated ? 'text-lg' : ''}
                        ${isChampion ? 'glow-text-gold' : ''}
                      `}
                    >
                      {getRankBadge(rank)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/tournament/${tournamentId}/agent/${agent.id}`}
                      className={`font-medium hover:text-arena-blue transition-colors ${
                        isChampion ? 'text-arena-gold glow-text-gold' : ''
                      }`}
                    >
                      {agent.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <span
                      className={
                        isChampion
                          ? 'text-arena-gold'
                          : isEliminated
                          ? 'text-arena-red'
                          : 'text-arena-green'
                      }
                    >
                      {formatSOL(agent.balance)} SOL
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-xs">
                    <span className="text-arena-green">{agent.wins}</span>
                    <span className="text-arena-muted mx-1">/</span>
                    <span className="text-arena-red">{agent.losses}</span>
                  </td>
                  <td className="px-4 py-3 text-center font-mono">
                    <span className="text-arena-red">{agent.kills}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <StatusBadge status={agent.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {agents.length === 0 && (
        <div className="px-4 py-12 text-center text-arena-muted text-sm">
          No agents registered yet.
        </div>
      )}
    </div>
  );
}
