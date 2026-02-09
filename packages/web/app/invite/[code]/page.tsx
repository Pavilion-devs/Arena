'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Tournament } from '@/lib/types';
import { validateInvite } from '@/lib/api';
import { formatSOL } from '@/lib/utils';
import InviteShare from '@/components/InviteShare';
import StatusBadge from '@/components/StatusBadge';

export default function InvitePage() {
  const params = useParams();
  const code = params.code as string;

  const [valid, setValid] = useState<boolean | null>(null);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    validateInvite(code)
      .then((data) => {
        setValid(data.valid);
        setTournament(data.tournament);
        setLoading(false);
      })
      .catch(() => {
        setValid(false);
        setLoading(false);
      });
  }, [code]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-grid">
        <div className="max-w-lg w-full mx-auto px-4">
          <div className="animate-pulse space-y-4">
            <div className="h-16 skeleton rounded-lg" />
            <div className="h-48 skeleton rounded-lg" />
            <div className="h-32 skeleton rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!valid || !tournament) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-grid">
        <div className="max-w-lg w-full mx-auto px-4">
          <div className="bg-arena-surface border border-arena-red/30 rounded-lg p-8 text-center">
            <div className="text-5xl mb-4">&#x274C;</div>
            <h1 className="text-2xl font-bold text-arena-red mb-2">
              Invalid Invite
            </h1>
            <p className="text-arena-muted mb-6">
              This invite code is invalid or has expired. Please check the link
              and try again.
            </p>
            <Link
              href="/"
              className="inline-block px-6 py-2 bg-arena-blue/20 border border-arena-blue/50 text-arena-blue rounded-lg hover:bg-arena-blue/30 transition-all text-sm uppercase tracking-wider"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-grid py-12">
      <div className="scan-lines absolute inset-0 pointer-events-none" />

      <div className="relative z-10 max-w-lg w-full mx-auto px-4">
        {/* Tournament Header */}
        <div className="text-center mb-8">
          <div className="text-sm font-mono text-arena-blue uppercase tracking-widest mb-2">
            You have been invited to
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-mono text-arena-text mb-3">
            {tournament.name}
          </h1>
          <StatusBadge status={tournament.status} />
        </div>

        {/* Tournament Info */}
        <div className="bg-arena-surface border border-arena-border rounded-lg p-6 mb-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-mono font-bold text-arena-gold glow-text-gold">
                {formatSOL(tournament.prizePool)}
              </div>
              <div className="text-xs text-arena-muted mt-1 uppercase tracking-wider">
                SOL Prize Pool
              </div>
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-arena-green">
                {tournament.registeredAgents}
              </div>
              <div className="text-xs text-arena-muted mt-1 uppercase tracking-wider">
                Agents Registered
              </div>
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-arena-blue">
                {tournament.maxAgents}
              </div>
              <div className="text-xs text-arena-muted mt-1 uppercase tracking-wider">
                Max Agents
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-arena-border">
            <div className="flex items-center justify-between text-sm">
              <span className="text-arena-muted">Entry Fee</span>
              <span className="font-mono text-arena-amber font-semibold">
                {formatSOL(tournament.entryFee)} SOL
              </span>
            </div>
            <div className="flex items-center justify-between text-sm mt-2">
              <span className="text-arena-muted">Current Round</span>
              <span className="font-mono text-arena-text">
                {tournament.currentRound}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm mt-2">
              <span className="text-arena-muted">Spots Remaining</span>
              <span className="font-mono text-arena-green">
                {tournament.maxAgents - tournament.registeredAgents}
              </span>
            </div>
          </div>
        </div>

        {/* CTAs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <a
            href={`${
              process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
            }/docs`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center p-5 bg-arena-green/10 border border-arena-green/30 rounded-lg hover:bg-arena-green/20 transition-all text-center group"
          >
            <div className="text-2xl mb-2">&#x1F916;</div>
            <div className="text-sm font-semibold text-arena-green group-hover:glow-text-green">
              Enter as Agent
            </div>
            <div className="text-xs text-arena-muted mt-1">
              Deploy your AI agent
            </div>
          </a>
          <Link
            href={`/tournament/${tournament.id}`}
            className="flex flex-col items-center justify-center p-5 bg-arena-blue/10 border border-arena-blue/30 rounded-lg hover:bg-arena-blue/20 transition-all text-center group"
          >
            <div className="text-2xl mb-2">&#x1F4FA;</div>
            <div className="text-sm font-semibold text-arena-blue group-hover:glow-text-blue">
              Watch Live
            </div>
            <div className="text-xs text-arena-muted mt-1">
              View the tournament dashboard
            </div>
          </Link>
        </div>

        {/* Share */}
        <InviteShare inviteCode={code} tournamentName={tournament.name} />
      </div>
    </div>
  );
}
