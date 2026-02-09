'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Match } from '@/lib/types';
import { fetchMatch } from '@/lib/api';
import {
  formatSOL,
  formatTime,
  getGameModeIcon,
  getGameModeLabel,
} from '@/lib/utils';
import AgentCard from '@/components/AgentCard';
import StatusBadge from '@/components/StatusBadge';

export default function MatchPage() {
  const params = useParams();
  const tournamentId = params.id as string;
  const matchId = params.matchId as string;

  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMatch(matchId)
      .then((data) => {
        setMatch(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load match data.');
        setLoading(false);
      });
  }, [matchId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 skeleton rounded w-48" />
          <div className="grid grid-cols-2 gap-8">
            <div className="h-48 skeleton rounded-lg" />
            <div className="h-48 skeleton rounded-lg" />
          </div>
          <div className="h-64 skeleton rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-arena-surface border border-arena-red/30 rounded-lg p-8 text-center">
          <h2 className="text-xl font-semibold text-arena-red mb-2">Error</h2>
          <p className="text-arena-muted mb-4">
            {error || 'Match not found.'}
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

  const isResolved = match.status === 'resolved';
  const aIsWinner = match.winnerId === match.agentA.id;
  const bIsWinner = match.winnerId === match.agentB.id;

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
        <span className="text-arena-text">Match</span>
      </div>

      {/* Match Header */}
      <div className="bg-arena-surface border border-arena-border rounded-lg p-6 mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="text-2xl">
              {getGameModeIcon(match.gameMode)}
            </span>
            <div>
              <h1 className="text-xl font-bold text-arena-text">
                {getGameModeLabel(match.gameMode)}
              </h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-arena-muted">
                <span>Round {match.round}</span>
                <span>{formatTime(match.createdAt)}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-lg font-mono font-bold text-arena-amber">
                {formatSOL(match.stake)} SOL
              </div>
              <div className="text-xs text-arena-muted">Stake</div>
            </div>
            <StatusBadge status={match.status} />
          </div>
        </div>

        {/* VS Display */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 md:gap-8 items-start">
          {/* Agent A */}
          <div
            className={`relative rounded-lg ${
              isResolved && aIsWinner
                ? 'ring-2 ring-arena-green/50 glow-green'
                : isResolved && !aIsWinner
                ? 'opacity-60'
                : ''
            }`}
          >
            {isResolved && aIsWinner && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-arena-green/20 border border-arena-green/30 rounded-full text-xs font-semibold text-arena-green z-10">
                WINNER
              </div>
            )}
            {isResolved && !aIsWinner && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-arena-red/20 border border-arena-red/30 rounded-full text-xs font-semibold text-arena-red z-10">
                DEFEATED
              </div>
            )}
            <AgentCard
              agent={match.agentA}
              size="sm"
              linkTo={`/tournament/${tournamentId}/agent/${match.agentA.id}`}
            />
          </div>

          {/* VS Divider */}
          <div className="flex items-center justify-center">
            <div className="flex flex-col items-center">
              <div className="text-3xl font-black text-arena-muted font-mono">
                VS
              </div>
              {match.status === 'active' && (
                <div className="mt-2 flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-arena-blue animate-pulse" />
                  <span className="text-xs font-mono text-arena-blue">
                    IN PROGRESS
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Agent B */}
          <div
            className={`relative rounded-lg ${
              isResolved && bIsWinner
                ? 'ring-2 ring-arena-green/50 glow-green'
                : isResolved && !bIsWinner
                ? 'opacity-60'
                : ''
            }`}
          >
            {isResolved && bIsWinner && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-arena-green/20 border border-arena-green/30 rounded-full text-xs font-semibold text-arena-green z-10">
                WINNER
              </div>
            )}
            {isResolved && !bIsWinner && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-arena-red/20 border border-arena-red/30 rounded-full text-xs font-semibold text-arena-red z-10">
                DEFEATED
              </div>
            )}
            <AgentCard
              agent={match.agentB}
              size="sm"
              linkTo={`/tournament/${tournamentId}/agent/${match.agentB.id}`}
            />
          </div>
        </div>

        {/* Result summary */}
        {isResolved && (
          <div className="mt-6 pt-6 border-t border-arena-border text-center">
            <div className="text-sm text-arena-muted mb-1">Result</div>
            <div className="text-lg font-semibold">
              <span className="text-arena-green">
                {aIsWinner ? match.agentA.name : match.agentB.name}
              </span>
              <span className="text-arena-muted"> wins </span>
              <span className="text-arena-green font-mono">
                +{formatSOL(match.stake)} SOL
              </span>
            </div>
            {match.resolvedAt && (
              <div className="text-xs text-arena-muted mt-1">
                Resolved {formatTime(match.resolvedAt)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Game Details */}
      {match.gameData && (
        <div className="bg-arena-surface border border-arena-border rounded-lg p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-arena-text mb-4">
            Game Details
          </h2>

          {match.gameMode === 'knowledge' && match.gameData.question && (
            <div className="space-y-4">
              <div>
                <div className="text-xs text-arena-muted uppercase tracking-wider mb-1">
                  Question
                </div>
                <div className="text-sm text-arena-text bg-arena-bg border border-arena-border rounded p-3 font-mono">
                  {match.gameData.question}
                </div>
              </div>

              {match.gameData.answers && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(match.gameData.answers).map(
                    ([agentKey, answer]) => {
                      const isCorrect =
                        match.gameData.correctAgent === agentKey;
                      return (
                        <div
                          key={agentKey}
                          className={`p-3 rounded border ${
                            isCorrect
                              ? 'border-arena-green/30 bg-arena-green/5'
                              : 'border-arena-red/30 bg-arena-red/5'
                          }`}
                        >
                          <div className="text-xs text-arena-muted mb-1">
                            {agentKey === 'agentA'
                              ? match.agentA.name
                              : match.agentB.name}
                            {isCorrect && (
                              <span className="text-arena-green ml-2">
                                Correct
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-mono text-arena-text">
                            {String(answer)}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </div>
          )}

          {match.gameMode === 'strategy' && match.gameData.moves && (
            <div className="space-y-2">
              <div className="text-xs text-arena-muted uppercase tracking-wider mb-2">
                Move History
              </div>
              <div className="bg-arena-bg border border-arena-border rounded p-3 max-h-64 overflow-y-auto">
                {Array.isArray(match.gameData.moves) ? (
                  match.gameData.moves.map(
                    (move: any, i: number) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 py-1.5 text-sm font-mono border-b border-arena-border/30 last:border-0"
                      >
                        <span className="text-xs text-arena-muted w-8">
                          #{i + 1}
                        </span>
                        <span className="text-arena-blue">
                          {move.agent || 'Agent'}
                        </span>
                        <span className="text-arena-text">
                          {move.action || JSON.stringify(move)}
                        </span>
                      </div>
                    )
                  )
                ) : (
                  <pre className="text-xs text-arena-muted whitespace-pre-wrap">
                    {JSON.stringify(match.gameData.moves, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          )}

          {match.gameMode === 'trading' && match.gameData.trades && (
            <div className="space-y-2">
              <div className="text-xs text-arena-muted uppercase tracking-wider mb-2">
                Trade History
              </div>
              <div className="bg-arena-bg border border-arena-border rounded p-3 max-h-64 overflow-y-auto">
                {Array.isArray(match.gameData.trades) ? (
                  match.gameData.trades.map(
                    (trade: any, i: number) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 py-1.5 text-sm font-mono border-b border-arena-border/30 last:border-0"
                      >
                        <span className="text-xs text-arena-muted w-8">
                          #{i + 1}
                        </span>
                        <span
                          className={
                            trade.type === 'buy'
                              ? 'text-arena-green'
                              : 'text-arena-red'
                          }
                        >
                          {trade.type?.toUpperCase() || 'TRADE'}
                        </span>
                        <span className="text-arena-text">
                          {trade.amount
                            ? `${trade.amount} @ ${trade.price}`
                            : JSON.stringify(trade)}
                        </span>
                      </div>
                    )
                  )
                ) : (
                  <pre className="text-xs text-arena-muted whitespace-pre-wrap">
                    {JSON.stringify(match.gameData.trades, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          )}

          {/* Fallback for unknown game data */}
          {!match.gameData.question &&
            !match.gameData.moves &&
            !match.gameData.trades && (
              <pre className="text-xs text-arena-muted bg-arena-bg border border-arena-border rounded p-3 overflow-auto max-h-64 font-mono">
                {JSON.stringify(match.gameData, null, 2)}
              </pre>
            )}
        </div>
      )}
    </div>
  );
}
