'use client';

import { formatSOL } from '@/lib/utils';

interface PrizePoolProps {
  prizePool: number;
  activeAgents: number;
  totalAgents: number;
}

export default function PrizePool({
  prizePool,
  activeAgents,
  totalAgents,
}: PrizePoolProps) {
  const eliminatedPercentage =
    totalAgents > 0 ? ((totalAgents - activeAgents) / totalAgents) * 100 : 0;
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset =
    circumference - (eliminatedPercentage / 100) * circumference;

  return (
    <div className="bg-arena-surface border border-arena-border rounded-lg p-6">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-arena-text mb-4">
        Prize Pool
      </h3>

      <div className="flex items-center gap-6">
        {/* Prize amount */}
        <div className="flex-1">
          <div className="text-3xl font-mono font-bold text-arena-gold glow-text-gold">
            {formatSOL(prizePool)}
          </div>
          <div className="text-sm text-arena-muted mt-1">SOL Total Prize</div>
        </div>

        {/* Progress ring */}
        <div className="relative w-24 h-24 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            {/* Background ring */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#1e1e2e"
              strokeWidth="6"
            />
            {/* Progress ring */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#ff3366"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-1000 ease-out"
            />
            {/* Active agents ring */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#00ff88"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={
                circumference -
                ((activeAgents / Math.max(totalAgents, 1)) * 100 / 100) *
                  circumference
              }
              className="transition-all duration-1000 ease-out"
              opacity="0.6"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-mono font-bold text-arena-text">
              {activeAgents}
            </span>
            <span className="text-[10px] text-arena-muted">remain</span>
          </div>
        </div>
      </div>

      {/* Agent count bar */}
      <div className="mt-4 pt-4 border-t border-arena-border">
        <div className="flex items-center justify-between text-xs text-arena-muted mb-2">
          <span>{activeAgents} active</span>
          <span>{totalAgents - activeAgents} eliminated</span>
        </div>
        <div className="w-full h-2 bg-arena-bg rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-arena-green to-arena-blue rounded-full transition-all duration-1000"
            style={{
              width: `${(activeAgents / Math.max(totalAgents, 1)) * 100}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
