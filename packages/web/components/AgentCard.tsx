'use client';

import Link from 'next/link';
import { Agent } from '@/lib/types';
import { formatSOL } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface AgentCardProps {
  agent: Agent;
  size?: 'sm' | 'lg';
  linkTo?: string;
}

export default function AgentCard({
  agent,
  size = 'sm',
  linkTo,
}: AgentCardProps) {
  const isLarge = size === 'lg';

  const content = (
    <div
      className={`bg-arena-surface border rounded-lg overflow-hidden transition-all ${
        agent.status === 'champion'
          ? 'border-arena-gold/40 glow-gold'
          : agent.status === 'active'
          ? 'border-arena-border hover:border-arena-blue/30'
          : agent.status === 'eliminated'
          ? 'border-arena-red/20 opacity-60'
          : 'border-arena-border'
      } ${isLarge ? 'p-6' : 'p-4'} ${linkTo ? 'card-hover cursor-pointer' : ''}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3
            className={`font-semibold ${
              isLarge ? 'text-xl' : 'text-sm'
            } ${
              agent.status === 'champion'
                ? 'text-arena-gold glow-text-gold'
                : 'text-arena-text'
            }`}
          >
            {agent.name}
          </h3>
          <p className="text-xs font-mono text-arena-muted mt-0.5">
            ID: {agent.id.slice(0, 8)}...
          </p>
        </div>
        <StatusBadge status={agent.status} />
      </div>

      {/* Balance */}
      <div
        className={`${isLarge ? 'mb-6' : 'mb-3'} ${
          isLarge ? 'p-4 bg-arena-bg rounded-lg border border-arena-border' : ''
        }`}
      >
        <div className="text-xs uppercase tracking-wider text-arena-muted mb-1">
          Balance
        </div>
        <div
          className={`font-mono font-bold ${isLarge ? 'text-3xl' : 'text-lg'} ${
            agent.status === 'eliminated'
              ? 'text-arena-red'
              : agent.status === 'champion'
              ? 'text-arena-gold glow-text-gold'
              : 'text-arena-green glow-text-green'
          }`}
        >
          {formatSOL(agent.balance)} SOL
        </div>
      </div>

      {/* Stats */}
      <div className={`grid grid-cols-3 gap-${isLarge ? '4' : '2'}`}>
        <div className={`${isLarge ? 'p-3 bg-arena-bg rounded-lg border border-arena-border' : ''}`}>
          <div className="text-xs text-arena-muted uppercase tracking-wider">
            Wins
          </div>
          <div
            className={`font-mono font-semibold text-arena-green ${
              isLarge ? 'text-2xl mt-1' : 'text-sm'
            }`}
          >
            {agent.wins}
          </div>
        </div>
        <div className={`${isLarge ? 'p-3 bg-arena-bg rounded-lg border border-arena-border' : ''}`}>
          <div className="text-xs text-arena-muted uppercase tracking-wider">
            Losses
          </div>
          <div
            className={`font-mono font-semibold text-arena-red ${
              isLarge ? 'text-2xl mt-1' : 'text-sm'
            }`}
          >
            {agent.losses}
          </div>
        </div>
        <div className={`${isLarge ? 'p-3 bg-arena-bg rounded-lg border border-arena-border' : ''}`}>
          <div className="text-xs text-arena-muted uppercase tracking-wider">
            Kills
          </div>
          <div
            className={`font-mono font-semibold text-arena-red ${
              isLarge ? 'text-2xl mt-1' : 'text-sm'
            }`}
          >
            {agent.kills}
          </div>
        </div>
      </div>
    </div>
  );

  if (linkTo) {
    return <Link href={linkTo}>{content}</Link>;
  }

  return content;
}
