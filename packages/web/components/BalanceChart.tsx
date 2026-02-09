'use client';

import { BalanceSnapshot } from '@/lib/types';
import { formatSOL } from '@/lib/utils';

interface BalanceChartProps {
  balanceHistory: BalanceSnapshot[];
}

export default function BalanceChart({ balanceHistory }: BalanceChartProps) {
  if (balanceHistory.length === 0) {
    return (
      <div className="bg-arena-surface border border-arena-border rounded-lg p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-arena-text mb-4">
          Balance History
        </h3>
        <div className="text-sm text-arena-muted text-center py-8">
          No balance data available yet.
        </div>
      </div>
    );
  }

  const startingBalance = balanceHistory[0]?.balance || 0;
  const values = balanceHistory.map((s) => s.balance);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const width = 600;
  const height = 200;
  const paddingX = 40;
  const paddingY = 20;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  const points = balanceHistory.map((snapshot, i) => {
    const x =
      paddingX +
      (i / Math.max(balanceHistory.length - 1, 1)) * chartWidth;
    const y =
      paddingY +
      chartHeight -
      ((snapshot.balance - minVal) / range) * chartHeight;
    return { x, y, ...snapshot };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${
    paddingY + chartHeight
  } L ${points[0].x} ${paddingY + chartHeight} Z`;

  const currentBalance = balanceHistory[balanceHistory.length - 1]?.balance || 0;
  const isAboveStart = currentBalance >= startingBalance;
  const strokeColor = isAboveStart ? '#00ff88' : '#ff3366';
  const fillColor = isAboveStart
    ? 'rgba(0, 255, 136, 0.1)'
    : 'rgba(255, 51, 102, 0.1)';

  return (
    <div className="bg-arena-surface border border-arena-border rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-arena-text">
          Balance History
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-xs text-arena-muted">Current:</span>
          <span
            className={`text-sm font-mono font-semibold ${
              isAboveStart ? 'text-arena-green' : 'text-arena-red'
            }`}
          >
            {formatSOL(currentBalance)} SOL
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = paddingY + chartHeight * (1 - frac);
          const val = minVal + range * frac;
          return (
            <g key={frac}>
              <line
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="#1e1e2e"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={paddingX - 4}
                y={y + 3}
                fill="#6b7280"
                fontSize="9"
                fontFamily="monospace"
                textAnchor="end"
              >
                {formatSOL(val)}
              </text>
            </g>
          );
        })}

        {/* Round labels */}
        {points.map((p, i) => (
          <text
            key={i}
            x={p.x}
            y={height - 2}
            fill="#6b7280"
            fontSize="9"
            fontFamily="monospace"
            textAnchor="middle"
          >
            R{p.round}
          </text>
        ))}

        {/* Area fill */}
        <path d={areaPath} fill={fillColor} />

        {/* Line */}
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((p, i) => (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r="4"
              fill="#12121a"
              stroke={strokeColor}
              strokeWidth="2"
            />
            {/* Tooltip on hover area */}
            <title>
              Round {p.round}: {formatSOL(p.balance)} SOL
            </title>
            <circle
              cx={p.x}
              cy={p.y}
              r="10"
              fill="transparent"
              className="cursor-pointer"
            />
          </g>
        ))}

        {/* Starting balance reference line */}
        <line
          x1={paddingX}
          y1={
            paddingY +
            chartHeight -
            ((startingBalance - minVal) / range) * chartHeight
          }
          x2={width - paddingX}
          y2={
            paddingY +
            chartHeight -
            ((startingBalance - minVal) / range) * chartHeight
          }
          stroke="#ffaa00"
          strokeWidth="1"
          strokeDasharray="6 3"
          opacity="0.4"
        />
      </svg>
    </div>
  );
}
