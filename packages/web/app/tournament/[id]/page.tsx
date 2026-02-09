'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Tournament, Agent, Match, GameEvent } from '@/lib/types';
import {
  fetchTournament,
  fetchLeaderboard,
  fetchEvents,
} from '@/lib/api';
import { useWebSocket } from '@/lib/ws';
import { formatSOL } from '@/lib/utils';
import Leaderboard from '@/components/Leaderboard';
import EventFeed from '@/components/EventFeed';
import MatchCard from '@/components/MatchCard';
import PrizePool from '@/components/PrizePool';
import RoundIndicator from '@/components/RoundIndicator';
import StatusBadge from '@/components/StatusBadge';

export default function TournamentPage() {
  const params = useParams();
  const tournamentId = params.id as string;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [apiEvents, setApiEvents] = useState<GameEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { events: wsEvents, connected } = useWebSocket(tournamentId);

  // Combine WS events with API events, deduplicate by id
  const allEvents = [...wsEvents, ...apiEvents]
    .filter(
      (event, index, self) =>
        index === self.findIndex((e) => e.id === event.id)
    )
    .sort((a, b) => b.id - a.id);

  // Derive active matches from events
  useEffect(() => {
    const activeMatchEvents = allEvents.filter(
      (e) => e.type === 'match_created' && e.data.status !== 'resolved'
    );
    const derivedMatches: Match[] = activeMatchEvents.slice(0, 6).map((e) => ({
      id: e.data.matchId || String(e.id),
      tournamentId,
      round: e.data.round || 0,
      agentA: {
        id: e.data.agentAId || '',
        name: e.data.agentA || 'Agent A',
        balance: e.data.agentABalance || 0,
        wins: 0,
        losses: 0,
        kills: 0,
        status: 'active',
        tournamentId,
      },
      agentB: {
        id: e.data.agentBId || '',
        name: e.data.agentB || 'Agent B',
        balance: e.data.agentBBalance || 0,
        wins: 0,
        losses: 0,
        kills: 0,
        status: 'active',
        tournamentId,
      },
      stake: e.data.stake || 0,
      gameMode: e.data.gameMode || 'knowledge',
      status: e.data.status || 'active',
      createdAt: e.createdAt,
    }));

    if (derivedMatches.length > 0) {
      setMatches(derivedMatches);
    }
  }, [allEvents, tournamentId]);

  // Initial data fetch
  const loadData = useCallback(async () => {
    try {
      const [tournamentData, agentsData, eventsData] = await Promise.all([
        fetchTournament(tournamentId),
        fetchLeaderboard(tournamentId),
        fetchEvents(tournamentId),
      ]);
      setTournament(tournamentData);
      setAgents(agentsData);
      setApiEvents(eventsData);
      setLoading(false);
    } catch (err) {
      setError('Failed to load tournament data. The API may be unavailable.');
      setLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll leaderboard every 5 seconds as fallback
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const agentsData = await fetchLeaderboard(tournamentId);
        setAgents(agentsData);
      } catch {
        // Silently fail polling
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [tournamentId]);

  // Refresh tournament data when we get certain events
  useEffect(() => {
    if (wsEvents.length > 0) {
      const lastEvent = wsEvents[0];
      if (
        lastEvent.type === 'round_started' ||
        lastEvent.type === 'tournament_complete'
      ) {
        fetchTournament(tournamentId)
          .then(setTournament)
          .catch(() => {});
      }
    }
  }, [wsEvents, tournamentId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-12 skeleton rounded-lg w-1/3" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-64 skeleton rounded-lg" />
              <div className="h-48 skeleton rounded-lg" />
            </div>
            <div className="space-y-4">
              <div className="h-40 skeleton rounded-lg" />
              <div className="h-40 skeleton rounded-lg" />
              <div className="h-64 skeleton rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-arena-surface border border-arena-red/30 rounded-lg p-8 text-center">
          <div className="text-4xl mb-4">&#x26A0;&#xFE0F;</div>
          <h2 className="text-xl font-semibold text-arena-red mb-2">
            Connection Error
          </h2>
          <p className="text-arena-muted mb-4">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              setError(null);
              loadData();
            }}
            className="px-6 py-2 bg-arena-blue/20 border border-arena-blue/50 text-arena-blue rounded-lg hover:bg-arena-blue/30 transition-all text-sm uppercase tracking-wider"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const currentGameMode =
    allEvents.find((e) => e.type === 'round_started')?.data?.gameMode ||
    'knowledge';

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-arena-text">
              {tournament?.name || 'Tournament'}
            </h1>
            <StatusBadge status={tournament?.status || 'pending'} />
          </div>
          <div className="flex items-center gap-4 mt-1 text-sm text-arena-muted">
            <span className="font-mono">
              Round {tournament?.currentRound || 0}
            </span>
            <span>
              {tournament?.activeAgents || 0}/{tournament?.registeredAgents || 0}{' '}
              agents
            </span>
            <div className="flex items-center gap-1.5">
              <div
                className={`w-2 h-2 rounded-full ${
                  connected ? 'bg-arena-green animate-pulse' : 'bg-arena-red'
                }`}
              />
              <span className="text-xs font-mono">
                {connected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-2xl font-mono font-bold text-arena-gold glow-text-gold">
            {formatSOL(tournament?.prizePool || 0)} SOL
          </div>
          <div className="text-xs text-arena-muted">Prize Pool</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Leaderboard + Matches */}
        <div className="lg:col-span-2 space-y-6">
          <Leaderboard
            agents={agents}
            tournamentId={tournamentId}
          />

          {/* Current Matches */}
          {matches.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-arena-text mb-3">
                Current Matches
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {matches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          <PrizePool
            prizePool={tournament?.prizePool || 0}
            activeAgents={tournament?.activeAgents || 0}
            totalAgents={tournament?.registeredAgents || 0}
          />

          <RoundIndicator
            currentRound={tournament?.currentRound || 0}
            gameMode={currentGameMode}
          />

          <EventFeed events={allEvents} />
        </div>
      </div>
    </div>
  );
}
