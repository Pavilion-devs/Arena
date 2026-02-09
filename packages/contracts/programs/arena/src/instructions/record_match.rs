use anchor_lang::prelude::*;
use crate::state::{Tournament, TournamentStatus, AgentEntry, AgentStatus, MatchResult};
use crate::errors::ArenaError;

#[derive(Accounts)]
#[instruction(match_id: u64)]
pub struct RecordMatch<'info> {
    #[account(
        constraint = authority.key() == tournament.authority @ ArenaError::Unauthorized,
    )]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [b"arena", tournament.tournament_id.to_le_bytes().as_ref()],
        bump = tournament.bump,
        constraint = tournament.status == TournamentStatus::Active @ ArenaError::InvalidTournamentStatus,
    )]
    pub tournament: Account<'info, Tournament>,

    #[account(
        mut,
        seeds = [b"agent", tournament.key().as_ref(), winner_entry.wallet.as_ref()],
        bump = winner_entry.bump,
        constraint = winner_entry.tournament == tournament.key(),
        constraint = winner_entry.status == AgentStatus::Active @ ArenaError::AgentNotActive,
    )]
    pub winner_entry: Account<'info, AgentEntry>,

    #[account(
        mut,
        seeds = [b"agent", tournament.key().as_ref(), loser_entry.wallet.as_ref()],
        bump = loser_entry.bump,
        constraint = loser_entry.tournament == tournament.key(),
        constraint = loser_entry.status == AgentStatus::Active @ ArenaError::AgentNotActive,
    )]
    pub loser_entry: Account<'info, AgentEntry>,

    #[account(
        init,
        payer = authority,
        space = MatchResult::INIT_SPACE,
        seeds = [b"match", tournament.key().as_ref(), match_id.to_le_bytes().as_ref()],
        bump,
    )]
    pub match_result: Account<'info, MatchResult>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<RecordMatch>,
    match_id: u64,
    stake: u64,
    game_mode: u8,
    round: u16,
) -> Result<()> {
    let winner_entry = &mut ctx.accounts.winner_entry;
    let loser_entry = &mut ctx.accounts.loser_entry;
    let tournament = &mut ctx.accounts.tournament;
    let match_result = &mut ctx.accounts.match_result;
    let clock = Clock::get()?;

    // Validate loser has enough balance for the stake
    require!(loser_entry.balance >= stake, ArenaError::InsufficientBalance);

    // Transfer stake from loser to winner in tracked balances
    loser_entry.balance = loser_entry.balance.checked_sub(stake).unwrap();
    winner_entry.balance = winner_entry.balance.checked_add(stake).unwrap();

    // Update win/loss records
    winner_entry.wins = winner_entry.wins.checked_add(1).unwrap();
    loser_entry.losses = loser_entry.losses.checked_add(1).unwrap();

    // Update current round on tournament if this round is higher
    if round > tournament.current_round {
        tournament.current_round = round;
    }

    // Initialize match result
    match_result.tournament = tournament.key();
    match_result.match_id = match_id;
    match_result.winner = winner_entry.wallet;
    match_result.loser = loser_entry.wallet;
    match_result.stake = stake;
    match_result.game_mode = game_mode;
    match_result.round = round;
    match_result.resolved_at = clock.unix_timestamp;
    match_result.bump = ctx.bumps.match_result;

    msg!(
        "Match {} recorded: {} beat {} (stake={}, mode={}, round={})",
        match_id,
        winner_entry.wallet,
        loser_entry.wallet,
        stake,
        game_mode,
        round
    );

    Ok(())
}
