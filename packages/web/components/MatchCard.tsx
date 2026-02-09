'use client';

import Link from 'next/link';
import { Match } from '@/lib/types';
import { formatSOL, getGameModeIcon, getGameModeLabel } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface MatchCardProps {
  match: Match;
}

export default function MatchCard({ match }: MatchCardProps) {
  const isResolved = match.status === 'resolved';
  const aIsWinner = match.winnerId === match.agentA.id;
  const bIsWinner = match.winnerId === match.agentB.id;

  return (
    <Link
      href={`/tournament/${match.tournamentId}/match/${match.id}`}
      className="block card-hover"
    >
      <div
        className={`bg-arena-surface border rounded-lg p-4 ${
          match.status === 'active'
            ? 'border-arena-blue/50 glow-blue'
            : 'border-arena-border'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-sm">
              {getGameModeIcon(match.gameMode)}
            </span>
            <span className="text-xs font-mono text-arena-muted uppercase">
              {getGameModeLabel(match.gameMode)}
            </span>
          </div>
          <StatusBadge status={match.status} />
        </div>

        {/* Agents */}
        <div className="flex items-center justify-between gap-4">
          {/* Agent A */}
          <div
            className={`flex-1 text-center p-3 rounded-lg border ${
              isResolved && aIsWinner
                ? 'border-arena-green/30 bg-arena-green/5'
                : isResolved && !aIsWinner
                ? 'border-arena-red/30 bg-arena-red/5 opacity-60'
                : 'border-arena-border/50 bg-arena-bg/50'
            }`}
          >
            <div
              className={`font-semibold text-sm truncate ${
                isResolved && aIsWinner ? 'text-arena-green' : ''
              }`}
            >
              {match.agentA.name}
            </div>
            <div className="text-xs font-mono text-arena-muted mt-1">
              {formatSOL(match.agentA.balance)} SOL
            </div>
            {isResolved && aIsWinner && (
              <div className="text-xs text-arena-green mt-1 font-semibold">
                WINNER
              </div>
            )}
          </div>

          {/* VS */}
          <div className="shrink-0 flex flex-col items-center">
            <span className="text-xs font-bold text-arena-muted">VS</span>
            <div className="text-xs font-mono text-arena-amber mt-1">
              {formatSOL(match.stake)} SOL
            </div>
          </div>

          {/* Agent B */}
          <div
            className={`flex-1 text-center p-3 rounded-lg border ${
              isResolved && bIsWinner
                ? 'border-arena-green/30 bg-arena-green/5'
                : isResolved && !bIsWinner
                ? 'border-arena-red/30 bg-arena-red/5 opacity-60'
                : 'border-arena-border/50 bg-arena-bg/50'
            }`}
          >
            <div
              className={`font-semibold text-sm truncate ${
                isResolved && bIsWinner ? 'text-arena-green' : ''
              }`}
            >
              {match.agentB.name}
            </div>
            <div className="text-xs font-mono text-arena-muted mt-1">
              {formatSOL(match.agentB.balance)} SOL
            </div>
            {isResolved && bIsWinner && (
              <div className="text-xs text-arena-green mt-1 font-semibold">
                WINNER
              </div>
            )}
          </div>
        </div>

        {/* Round info */}
        <div className="mt-3 text-xs font-mono text-arena-muted text-center">
          Round {match.round}
        </div>
      </div>
    </Link>
  );
}
