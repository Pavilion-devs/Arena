import crypto from 'crypto';
import { config } from '../config';
import { AgentWalletClient } from './agent-wallet';

let initialized = false;
let walletClient: AgentWalletClient | null = null;

function isLiveMode(): boolean {
  return !!config.AGENT_WALLET_TOKEN && !!config.AGENT_WALLET_USERNAME;
}

export function initSolanaClient(rpcUrl: string): void {
  if (isLiveMode()) {
    walletClient = new AgentWalletClient(
      config.AGENT_WALLET_TOKEN,
      config.AGENT_WALLET_USERNAME,
      config.AGENT_WALLET_ADDRESS
    );
    console.log(`[Solana] Initializing client with AgentWallet (live mode) user=${config.AGENT_WALLET_USERNAME} address=${config.AGENT_WALLET_ADDRESS}`);
  } else {
    console.log(`[Solana] Initializing client with RPC: ${rpcUrl} (mock mode - set AGENT_WALLET_TOKEN to enable live mode)`);
  }
  initialized = true;
}

function mockTxSignature(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Get the AgentWallet client instance (null if mock mode)
 */
export function getWalletClient(): AgentWalletClient | null {
  return walletClient;
}

// ===== On-chain operations =====
// createTournament, registerAgent, recordMatch, eliminateAgent remain mock/log-only
// since the Anchor program isn't deployed yet.

export async function createTournamentOnChain(tournament: {
  id: string;
  name: string;
  entryFee: number;
}): Promise<string> {
  const sig = mockTxSignature();
  console.log(`[Solana/Mock] createTournament: ${tournament.name} (${tournament.id}) -> tx: ${sig.slice(0, 16)}...`);
  return sig;
}

export async function registerAgentOnChain(agent: {
  id: string;
  walletAddress: string | null;
}, tournament: {
  id: string;
}): Promise<string> {
  const sig = mockTxSignature();
  console.log(`[Solana/Mock] registerAgent: ${agent.id} in tournament ${tournament.id} -> tx: ${sig.slice(0, 16)}...`);
  return sig;
}

export async function recordMatchOnChain(match: {
  matchId: string;
  tournamentId: string;
  winnerId: string | null;
  loserId: string | null;
  stake: number;
}): Promise<string> {
  const sig = mockTxSignature();
  console.log(`[Solana/Mock] recordMatch: ${match.matchId} winner=${match.winnerId} stake=${match.stake} -> tx: ${sig.slice(0, 16)}...`);
  return sig;
}

export async function eliminateAgentOnChain(agent: {
  id: string;
}, tournament: {
  id: string;
}): Promise<string> {
  const sig = mockTxSignature();
  console.log(`[Solana/Mock] eliminateAgent: ${agent.id} from tournament ${tournament.id} -> tx: ${sig.slice(0, 16)}...`);
  return sig;
}

/**
 * Distribute prizes: real SOL transfer when AgentWallet is configured, mock otherwise.
 */
export async function distributePrizesOnChain(data: {
  tournamentId: string;
  championId: string;
  championWallet: string | null;
  prizePool: number;
}): Promise<string> {
  // Live mode: transfer real SOL to champion wallet
  if (walletClient && data.championWallet) {
    try {
      // Convert lamports to SOL (prizePool is in lamports in the DB)
      const solAmount = (data.prizePool / 1_000_000_000).toFixed(9);
      console.log(`[Solana/Live] distributePrizes: transferring ${solAmount} SOL to ${data.championWallet} for tournament ${data.tournamentId}`);

      const result = await walletClient.transferSOL(data.championWallet, solAmount);
      const txSig = result?.transactionHash || result?.signature || result?.tx || 'live-tx';
      console.log(`[Solana/Live] distributePrizes: success -> tx: ${String(txSig).slice(0, 32)}...`);
      return String(txSig);
    } catch (err: any) {
      console.error(`[Solana/Live] distributePrizes failed: ${err.message}`);
      // Fall through to mock
    }
  }

  // Mock mode
  const sig = mockTxSignature();
  console.log(`[Solana/Mock] distributePrizes: tournament=${data.tournamentId} champion=${data.championId} pool=${data.prizePool} -> tx: ${sig.slice(0, 16)}...`);
  return sig;
}

/**
 * Get the server/treasury wallet balance.
 * Returns SOL balance as a number, or 0 in mock mode.
 */
export async function getServerBalance(): Promise<number> {
  if (walletClient) {
    try {
      const balances = await walletClient.getBalances();
      // The API response structure may vary; try common shapes
      if (typeof balances === 'number') return balances;
      if (balances?.sol !== undefined) return Number(balances.sol);
      if (balances?.balance !== undefined) return Number(balances.balance);
      if (Array.isArray(balances)) {
        const sol = balances.find((b: any) => b.asset === 'sol' || b.symbol === 'SOL' || b.token === 'sol');
        if (sol) return Number(sol.amount || sol.balance || 0);
      }
      if (balances?.balances && Array.isArray(balances.balances)) {
        const sol = balances.balances.find((b: any) => b.asset === 'sol' || b.symbol === 'SOL' || b.token === 'sol');
        if (sol) return Number(sol.amount || sol.balance || 0);
      }
      console.log(`[Solana/Live] getServerBalance: unexpected response shape:`, JSON.stringify(balances).slice(0, 200));
      return 0;
    } catch (err: any) {
      console.error(`[Solana/Live] getServerBalance failed: ${err.message}`);
      return 0;
    }
  }

  console.log(`[Solana/Mock] getServerBalance -> 0 (mock mode)`);
  return 0;
}

/**
 * Request devnet funding via AgentWallet faucet (0.1 SOL, 3/24h limit).
 * No-op in mock mode.
 */
export async function requestDevnetFunding(): Promise<{ success: boolean; message: string }> {
  if (walletClient) {
    try {
      const result = await walletClient.requestFaucet();
      console.log(`[Solana/Live] requestDevnetFunding: success`, result);
      return { success: true, message: 'Faucet request successful. 0.1 devnet SOL incoming.' };
    } catch (err: any) {
      console.error(`[Solana/Live] requestDevnetFunding failed: ${err.message}`);
      return { success: false, message: err.message };
    }
  }

  console.log(`[Solana/Mock] requestDevnetFunding: no-op (mock mode)`);
  return { success: false, message: 'Mock mode - no AgentWallet configured. Set AGENT_WALLET_TOKEN to enable.' };
}
