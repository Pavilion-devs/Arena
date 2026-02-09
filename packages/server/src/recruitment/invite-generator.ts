import crypto from 'crypto';

/**
 * Generate a unique, readable invite code
 */
export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let code = 'ARENA-';
  for (let i = 0; i < 8; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

/**
 * Create a full invite link from a code
 */
export function createInviteLink(code: string, baseUrl?: string): string {
  const base = baseUrl || 'http://localhost:3001';
  return `${base}/api/v1/invite/${code}`;
}
