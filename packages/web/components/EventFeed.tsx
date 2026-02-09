'use client';

import { useEffect, useRef } from 'react';
import { GameEvent } from '@/lib/types';
import { formatSOL, formatTime } from '@/lib/utils';

interface EventFeedProps {
  events: GameEvent[];
}

function renderEvent(event: GameEvent) {
  const { type, data } = event;

  switch (type) {
    case 'match_created':
      return (
        <div className="flex items-start gap-2">
          <span className="text-arena-blue shrink-0 mt-0.5">&#x2694;&#xFE0F;</span>
          <div>
            <span className="text-arena-text">
              <strong className="text-arena-blue">{data.agentA}</strong>
              {' vs '}
              <strong className="text-arena-blue">{data.agentB}</strong>
            </span>
            <span className="text-arena-muted ml-2 text-xs">
              ({data.gameMode || 'Battle'})
            </span>
          </div>
        </div>
      );

    case 'match_resolved':
      return (
        <div className="flex items-start gap-2">
          <span className="text-arena-green shrink-0 mt-0.5">&#x2705;</span>
          <div>
            <strong className="text-arena-green">{data.winner}</strong>
            <span className="text-arena-text"> defeated </span>
            <strong className="text-arena-red">{data.loser}</strong>
            {data.stake && (
              <span className="text-arena-green ml-1 font-mono text-xs">
                (+{formatSOL(data.stake)} SOL)
              </span>
            )}
          </div>
        </div>
      );

    case 'agent_eliminated':
      return (
        <div className="flex items-start gap-2">
          <span className="text-arena-red shrink-0 mt-0.5">&#x1F480;</span>
          <div>
            <strong className="text-arena-red glow-text-red">{data.agent || data.name}</strong>
            <span className="text-arena-red font-semibold">
              {' has been ELIMINATED'}
            </span>
            {data.finalBalance !== undefined && (
              <span className="text-arena-muted ml-1 font-mono text-xs">
                (Final: {formatSOL(data.finalBalance)} SOL)
              </span>
            )}
          </div>
        </div>
      );

    case 'round_started':
      return (
        <div className="flex items-start gap-2">
          <span className="text-arena-amber shrink-0 mt-0.5">&#x1F4E2;</span>
          <div>
            <span className="text-arena-amber font-semibold">
              Round {data.round} begins
            </span>
            {data.gameMode && (
              <span className="text-arena-muted ml-1">
                - {data.gameMode} Games
              </span>
            )}
          </div>
        </div>
      );

    case 'tournament_complete':
      return (
        <div className="flex items-start gap-2">
          <span className="text-arena-gold shrink-0 mt-0.5">&#x1F3C6;</span>
          <div>
            <span className="text-arena-gold font-bold glow-text-gold">
              Tournament Over!
            </span>
            {data.champion && (
              <span className="text-arena-gold">
                {' Champion: '}
                <strong>{data.champion}</strong>
              </span>
            )}
          </div>
        </div>
      );

    case 'tournament_started':
      return (
        <div className="flex items-start gap-2">
          <span className="text-arena-green shrink-0 mt-0.5">&#x1F680;</span>
          <div>
            <span className="text-arena-green font-semibold">
              Tournament has started!
            </span>
            {data.agents && (
              <span className="text-arena-muted ml-1">
                ({data.agents} agents competing)
              </span>
            )}
          </div>
        </div>
      );

    default:
      return (
        <div className="flex items-start gap-2">
          <span className="text-arena-muted shrink-0 mt-0.5">&#x25CF;</span>
          <span className="text-arena-muted">
            {data.message || JSON.stringify(data)}
          </span>
        </div>
      );
  }
}

export default function EventFeed({ events }: EventFeedProps) {
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [events.length]);

  return (
    <div className="bg-arena-surface border border-arena-border rounded-lg overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-arena-border flex items-center justify-between shrink-0">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-arena-text">
          Live Feed
        </h2>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-arena-green animate-pulse" />
          <span className="text-xs font-mono text-arena-muted">
            {events.length} events
          </span>
        </div>
      </div>

      <div
        ref={feedRef}
        className="flex-1 overflow-y-auto max-h-[500px] divide-y divide-arena-border/30"
      >
        {events.length === 0 ? (
          <div className="px-4 py-12 text-center text-arena-muted text-sm">
            Waiting for events...
          </div>
        ) : (
          events.map((event, i) => (
            <div
              key={event.id || i}
              className={`px-4 py-3 text-sm animate-fade-in ${
                i === 0 ? 'bg-arena-blue/5' : ''
              }`}
            >
              {renderEvent(event)}
              <div className="text-xs text-arena-muted mt-1 font-mono">
                {formatTime(event.createdAt)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
