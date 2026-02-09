use anchor_lang::prelude::*;

#[error_code]
pub enum ArenaError {
    #[msg("Tournament is not in the correct status")]
    InvalidTournamentStatus,
    #[msg("Tournament is full")]
    TournamentFull,
    #[msg("Agent is already registered")]
    AgentAlreadyRegistered,
    #[msg("Agent is not active")]
    AgentNotActive,
    #[msg("Insufficient balance")]
    InsufficientBalance,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Tournament not completed")]
    TournamentNotCompleted,
    #[msg("Prizes already distributed")]
    PrizesAlreadyDistributed,
}
