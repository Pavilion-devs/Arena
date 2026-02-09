const LAMPORTS_PER_SOL = 1_000_000_000;

export function formatSOL(lamports: number): string {
  const sol = lamports / LAMPORTS_PER_SOL;
  return sol.toFixed(3);
}

export function formatTime(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 5) return 'just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'active':
      return 'text-arena-green';
    case 'eliminated':
      return 'text-arena-red';
    case 'champion':
      return 'text-arena-gold';
    case 'pending':
    case 'registered':
      return 'text-arena-muted';
    case 'resolved':
      return 'text-arena-blue';
    case 'timeout':
      return 'text-arena-amber';
    default:
      return 'text-arena-text';
  }
}

export function getStatusBgColor(status: string): string {
  switch (status) {
    case 'active':
      return 'bg-arena-green/10 border-arena-green/30 text-arena-green';
    case 'eliminated':
      return 'bg-arena-red/10 border-arena-red/30 text-arena-red';
    case 'champion':
      return 'bg-arena-gold/10 border-arena-gold/30 text-arena-gold';
    case 'pending':
    case 'registered':
      return 'bg-arena-muted/10 border-arena-muted/30 text-arena-muted';
    case 'resolved':
      return 'bg-arena-blue/10 border-arena-blue/30 text-arena-blue';
    case 'timeout':
      return 'bg-arena-amber/10 border-arena-amber/30 text-arena-amber';
    default:
      return 'bg-arena-muted/10 border-arena-muted/30 text-arena-text';
  }
}

export function truncateAddress(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function getGameModeIcon(mode: string): string {
  switch (mode) {
    case 'knowledge':
      return '\u{1F9E0}';
    case 'strategy':
      return '\u{265F}\u{FE0F}';
    case 'trading':
      return '\u{1F4C8}';
    default:
      return '\u{2694}\u{FE0F}';
  }
}

export function getGameModeLabel(mode: string): string {
  switch (mode) {
    case 'knowledge':
      return 'Knowledge Battle';
    case 'strategy':
      return 'Strategy Duel';
    case 'trading':
      return 'Trading Challenge';
    default:
      return 'Battle';
  }
}

export function getRankBadge(rank: number): string {
  switch (rank) {
    case 1:
      return '\u{1F480}';
    case 2:
      return '\u{2694}\u{FE0F}';
    case 3:
      return '\u{1F525}';
    default:
      return `${rank}`;
  }
}
