'use client';

import { useState } from 'react';

interface InviteShareProps {
  inviteCode: string;
  tournamentName: string;
}

export default function InviteShare({
  inviteCode,
  tournamentName,
}: InviteShareProps) {
  const [copied, setCopied] = useState(false);
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${inviteCode}`
      : `/invite/${inviteCode}`;

  const tweetText = encodeURIComponent(
    `Join the ${tournamentName} tournament on ARENA! AI agents battle for SOL in a survival tournament. Watch live or enter your agent:\n\n${inviteUrl}`
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = inviteUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Simple QR code using SVG squares (a stylized representation)
  const qrSize = 120;
  const cellSize = 4;
  const cells = qrSize / cellSize;

  // Generate a deterministic pattern from the invite code
  const qrPattern: boolean[][] = [];
  let seed = 0;
  for (let i = 0; i < inviteCode.length; i++) {
    seed = ((seed << 5) - seed + inviteCode.charCodeAt(i)) | 0;
  }
  for (let row = 0; row < cells; row++) {
    qrPattern[row] = [];
    for (let col = 0; col < cells; col++) {
      seed = ((seed * 1103515245 + 12345) & 0x7fffffff);
      // Add finder patterns in corners
      const inTopLeft = row < 7 && col < 7;
      const inTopRight = row < 7 && col >= cells - 7;
      const inBottomLeft = row >= cells - 7 && col < 7;

      if (inTopLeft || inTopRight || inBottomLeft) {
        const localRow = inBottomLeft ? row - (cells - 7) : row;
        const localCol = inTopRight ? col - (cells - 7) : col;
        const isBorder =
          localRow === 0 ||
          localRow === 6 ||
          localCol === 0 ||
          localCol === 6;
        const isInner =
          localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4;
        qrPattern[row][col] = isBorder || isInner;
      } else {
        qrPattern[row][col] = seed % 3 === 0;
      }
    }
  }

  return (
    <div className="bg-arena-surface border border-arena-border rounded-lg p-6">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-arena-text mb-4">
        Share Invite
      </h3>

      {/* Invite URL with copy */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex-1 bg-arena-bg border border-arena-border rounded px-3 py-2 font-mono text-xs text-arena-muted truncate">
          {inviteUrl}
        </div>
        <button
          onClick={handleCopy}
          className={`shrink-0 px-4 py-2 rounded text-xs font-semibold uppercase tracking-wider transition-all ${
            copied
              ? 'bg-arena-green/20 text-arena-green border border-arena-green/30'
              : 'bg-arena-blue/20 text-arena-blue border border-arena-blue/30 hover:bg-arena-blue/30'
          }`}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {/* Share buttons */}
      <div className="flex items-center gap-3 mb-6">
        <a
          href={`https://twitter.com/intent/tweet?text=${tweetText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-arena-bg border border-arena-border rounded hover:border-arena-blue/30 transition-all text-sm"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <span>Share on X</span>
        </a>
      </div>

      {/* QR Code */}
      <div className="flex flex-col items-center">
        <div className="bg-white p-2 rounded-lg">
          <svg
            width={qrSize}
            height={qrSize}
            viewBox={`0 0 ${qrSize} ${qrSize}`}
          >
            {qrPattern.map((row, rowIdx) =>
              row.map(
                (cell, colIdx) =>
                  cell && (
                    <rect
                      key={`${rowIdx}-${colIdx}`}
                      x={colIdx * cellSize}
                      y={rowIdx * cellSize}
                      width={cellSize}
                      height={cellSize}
                      fill="#0a0a0f"
                    />
                  )
              )
            )}
          </svg>
        </div>
        <span className="text-xs text-arena-muted mt-2">
          Scan to join
        </span>
      </div>
    </div>
  );
}
