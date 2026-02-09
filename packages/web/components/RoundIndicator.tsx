'use client';

import { getGameModeIcon, getGameModeLabel } from '@/lib/utils';

interface RoundIndicatorProps {
  currentRound: number;
  totalRounds?: number;
  gameMode: string;
}

export default function RoundIndicator({
  currentRound,
  totalRounds,
  gameMode,
}: RoundIndicatorProps) {
  const maxDots = totalRounds || Math.max(currentRound + 2, 6);

  return (
    <div className="bg-arena-surface border border-arena-border rounded-lg p-6">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-arena-text mb-4">
        Current Round
      </h3>

      <div className="flex items-center gap-4 mb-4">
        <div className="text-4xl font-mono font-bold text-arena-blue glow-text-blue">
          {currentRound}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">{getGameModeIcon(gameMode)}</span>
            <span className="text-sm font-medium text-arena-text">
              {getGameModeLabel(gameMode)}
            </span>
          </div>
          {totalRounds && (
            <div className="text-xs text-arena-muted mt-1">
              of {totalRounds} rounds
            </div>
          )}
        </div>
      </div>

      {/* Round progress dots */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {Array.from({ length: maxDots }, (_, i) => {
          const roundNum = i + 1;
          const isCompleted = roundNum < currentRound;
          const isCurrent = roundNum === currentRound;
          const isFuture = roundNum > currentRound;

          return (
            <div
              key={i}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                isCurrent
                  ? 'bg-arena-blue glow-blue scale-125'
                  : isCompleted
                  ? 'bg-arena-green/60'
                  : isFuture
                  ? 'bg-arena-border'
                  : ''
              }`}
              title={`Round ${roundNum}${
                isCurrent ? ' (current)' : isCompleted ? ' (completed)' : ''
              }`}
            />
          );
        })}
      </div>

      {/* Game mode color indicator */}
      <div className="mt-4 pt-4 border-t border-arena-border">
        <div className="flex items-center gap-3">
          {['knowledge', 'strategy', 'trading'].map((mode) => (
            <div key={mode} className="flex items-center gap-1.5">
              <span className="text-xs">{getGameModeIcon(mode)}</span>
              <span
                className={`text-xs ${
                  mode === gameMode
                    ? 'text-arena-blue font-semibold'
                    : 'text-arena-muted'
                }`}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
