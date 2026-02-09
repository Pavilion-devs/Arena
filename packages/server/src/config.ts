export const config = {
  PORT: parseInt(process.env.PORT || '3001', 10),
  DATABASE_PATH: process.env.DATABASE_PATH || './data/arena.db',
  SOLANA_RPC: process.env.SOLANA_RPC || 'https://api.devnet.solana.com',
  ADMIN_KEY: process.env.ADMIN_KEY || 'arena_admin_secret',
  WS_PORT: parseInt(process.env.WS_PORT || process.env.PORT || '3001', 10),
  MATCH_TIMEOUT_SECONDS: parseInt(process.env.MATCH_TIMEOUT_SECONDS || '30', 10),
  MIN_STAKE: parseInt(process.env.MIN_STAKE || '1000000', 10),
  STAKE_PERCENTAGE: parseFloat(process.env.STAKE_PERCENTAGE || '0.15'),
  AGENT_WALLET_TOKEN: process.env.AGENT_WALLET_TOKEN || '',
  AGENT_WALLET_USERNAME: process.env.AGENT_WALLET_USERNAME || '',
  AGENT_WALLET_ADDRESS: process.env.AGENT_WALLET_ADDRESS || '',
};
