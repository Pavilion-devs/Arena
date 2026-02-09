import { config } from '../config';

/**
 * Calculate stake for a match based on both agents' balances.
 * Uses escalating stakes: base 15%, increasing to 25% after round 5, 35% after round 10.
 * Minimum stake is MIN_STAKE (0.001 SOL in lamports)
 */
export function calculateStake(balanceA: number, balanceB: number, round: number = 1): number {
  const minBalance = Math.min(balanceA, balanceB);

  // Escalating stake percentage based on round
  let pct = config.STAKE_PERCENTAGE;
  if (round >= 10) pct = Math.max(pct, 0.35);
  else if (round >= 5) pct = Math.max(pct, 0.25);

  const stake = Math.floor(minBalance * pct);
  return Math.max(stake, config.MIN_STAKE);
}
