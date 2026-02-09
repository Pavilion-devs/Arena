use anchor_lang::prelude::*;

#[account]
pub struct Tournament {
    /// Admin who created the tournament
    pub authority: Pubkey,
    /// Unique tournament identifier
    pub tournament_id: u64,
    /// Entry fee in lamports
    pub entry_fee: u64,
    /// Total pooled SOL in lamports
    pub prize_pool: u64,
    /// Maximum number of agents allowed
    pub max_agents: u16,
    /// Number of currently registered agents
    pub registered_agents: u16,
    /// Number of currently active (non-eliminated) agents
    pub active_agents: u16,
    /// Current round number
    pub current_round: u16,
    /// Tournament lifecycle status
    pub status: TournamentStatus,
    /// The champion's wallet (set after completion)
    pub champion: Option<Pubkey>,
    /// Unix timestamp of creation
    pub created_at: i64,
    /// PDA bump seed
    pub bump: u8,
}

impl Tournament {
    /// Discriminator (8) + authority (32) + tournament_id (8) + entry_fee (8) +
    /// prize_pool (8) + max_agents (2) + registered_agents (2) + active_agents (2) +
    /// current_round (2) + status (1+0) + champion (1+32) + created_at (8) + bump (1)
    pub const INIT_SPACE: usize = 8 + 32 + 8 + 8 + 8 + 2 + 2 + 2 + 2 + 1 + (1 + 32) + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum TournamentStatus {
    Pending,
    Active,
    Completed,
}

#[account]
pub struct AgentEntry {
    /// The tournament this agent is registered in
    pub tournament: Pubkey,
    /// The agent's wallet address
    pub wallet: Pubkey,
    /// Tracked balance in lamports
    pub balance: u64,
    /// Number of match wins
    pub wins: u32,
    /// Number of match losses
    pub losses: u32,
    /// Number of agents eliminated by this agent
    pub kills: u32,
    /// Agent lifecycle status
    pub status: AgentStatus,
    /// Unix timestamp of registration
    pub registered_at: i64,
    /// PDA bump seed
    pub bump: u8,
}

impl AgentEntry {
    /// Discriminator (8) + tournament (32) + wallet (32) + balance (8) +
    /// wins (4) + losses (4) + kills (4) + status (1+0) + registered_at (8) + bump (1)
    pub const INIT_SPACE: usize = 8 + 32 + 32 + 8 + 4 + 4 + 4 + 1 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum AgentStatus {
    Active,
    Eliminated,
    Champion,
}

#[account]
pub struct MatchResult {
    /// The tournament this match belongs to
    pub tournament: Pubkey,
    /// Unique match identifier
    pub match_id: u64,
    /// Winner's wallet address
    pub winner: Pubkey,
    /// Loser's wallet address
    pub loser: Pubkey,
    /// Amount staked in lamports
    pub stake: u64,
    /// Game mode: 0=knowledge, 1=strategy, 2=trading
    pub game_mode: u8,
    /// Round number
    pub round: u16,
    /// Unix timestamp of resolution
    pub resolved_at: i64,
    /// PDA bump seed
    pub bump: u8,
}

impl MatchResult {
    /// Discriminator (8) + tournament (32) + match_id (8) + winner (32) +
    /// loser (32) + stake (8) + game_mode (1) + round (2) + resolved_at (8) + bump (1)
    pub const INIT_SPACE: usize = 8 + 32 + 8 + 32 + 32 + 8 + 1 + 2 + 8 + 1;
}
