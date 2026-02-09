/**
 * AgentWallet REST API client
 * https://agentwallet.mcpay.tech/api
 *
 * Requires env vars:
 *   AGENT_WALLET_TOKEN=mf_xxx
 *   AGENT_WALLET_USERNAME=xxx
 *   AGENT_WALLET_ADDRESS=xxx (solana address)
 */

export class AgentWalletClient {
  private baseUrl = 'https://agentwallet.mcpay.tech/api';
  private token: string;
  private username: string;
  private address: string;

  constructor(token: string, username: string, address: string) {
    this.token = token;
    this.username = username;
    this.address = address;
  }

  getAddress(): string {
    return this.address;
  }

  getUsername(): string {
    return this.username;
  }

  private async request(
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>
  ): Promise<any> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
    };

    const options: RequestInit = { method, headers };
    if (body && method === 'POST') {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const text = await response.text().catch(() => 'Unknown error');
      throw new Error(`AgentWallet API ${method} ${path} failed (${response.status}): ${text}`);
    }

    return response.json();
  }

  /**
   * Get wallet balances
   */
  async getBalances(): Promise<any> {
    return this.request('GET', `/wallets/${this.username}/balances`);
  }

  /**
   * Transfer SOL to another address
   */
  async transferSOL(
    to: string,
    amount: string,
    network: string = 'devnet'
  ): Promise<any> {
    return this.request('POST', `/wallets/${this.username}/actions/transfer-solana`, {
      to,
      amount,
      asset: 'sol',
      network,
    });
  }

  /**
   * Request devnet SOL from faucet (0.1 SOL, 3/24h limit)
   */
  async requestFaucet(): Promise<any> {
    return this.request('POST', `/wallets/${this.username}/actions/faucet-sol`, {});
  }

  /**
   * Sign a message using the wallet's Solana key
   */
  async signMessage(message: string): Promise<any> {
    return this.request('POST', `/wallets/${this.username}/actions/sign-message`, {
      chain: 'solana',
      message,
    });
  }
}

/**
 * Static helper: start an OTP connect flow (no auth required)
 */
export async function connectStart(email: string): Promise<any> {
  const response = await fetch('https://agentwallet.mcpay.tech/api/connect/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => 'Unknown error');
    throw new Error(`AgentWallet connect/start failed (${response.status}): ${text}`);
  }
  return response.json();
}

/**
 * Static helper: complete OTP connect flow (no auth required)
 */
export async function connectComplete(
  username: string,
  email: string,
  otp: string
): Promise<{ apiToken: string; solanaAddress: string }> {
  const response = await fetch('https://agentwallet.mcpay.tech/api/connect/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, otp }),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => 'Unknown error');
    throw new Error(`AgentWallet connect/complete failed (${response.status}): ${text}`);
  }
  return response.json();
}
