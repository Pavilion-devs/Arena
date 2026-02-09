use anchor_lang::prelude::*;
use anchor_lang::system_program;
use crate::state::{Tournament, TournamentStatus, AgentEntry, AgentStatus};
use crate::errors::ArenaError;

#[derive(Accounts)]
pub struct RegisterAgent<'info> {
    #[account(mut)]
    pub agent_wallet: Signer<'info>,

    #[account(
        mut,
        seeds = [b"arena", tournament.tournament_id.to_le_bytes().as_ref()],
        bump = tournament.bump,
        constraint = tournament.status == TournamentStatus::Pending @ ArenaError::InvalidTournamentStatus,
        constraint = tournament.registered_agents < tournament.max_agents @ ArenaError::TournamentFull,
    )]
    pub tournament: Account<'info, Tournament>,

    #[account(
        init,
        payer = agent_wallet,
        space = AgentEntry::INIT_SPACE,
        seeds = [b"agent", tournament.key().as_ref(), agent_wallet.key().as_ref()],
        bump,
    )]
    pub agent_entry: Account<'info, AgentEntry>,

    /// CHECK: Treasury PDA that holds SOL for the tournament. Validated by seeds.
    #[account(
        mut,
        seeds = [b"treasury", tournament.tournament_id.to_le_bytes().as_ref()],
        bump,
    )]
    pub treasury: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<RegisterAgent>) -> Result<()> {
    let tournament = &mut ctx.accounts.tournament;
    let agent_entry = &mut ctx.accounts.agent_entry;
    let clock = Clock::get()?;

    // Transfer entry fee from agent wallet to treasury
    system_program::transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.agent_wallet.to_account_info(),
                to: ctx.accounts.treasury.to_account_info(),
            },
        ),
        tournament.entry_fee,
    )?;

    // Update tournament state
    tournament.prize_pool = tournament
        .prize_pool
        .checked_add(tournament.entry_fee)
        .unwrap();
    tournament.registered_agents = tournament.registered_agents.checked_add(1).unwrap();
    tournament.active_agents = tournament.active_agents.checked_add(1).unwrap();

    // Initialize agent entry
    agent_entry.tournament = tournament.key();
    agent_entry.wallet = ctx.accounts.agent_wallet.key();
    agent_entry.balance = tournament.entry_fee;
    agent_entry.wins = 0;
    agent_entry.losses = 0;
    agent_entry.kills = 0;
    agent_entry.status = AgentStatus::Active;
    agent_entry.registered_at = clock.unix_timestamp;
    agent_entry.bump = ctx.bumps.agent_entry;

    msg!(
        "Agent {} registered for tournament {}",
        ctx.accounts.agent_wallet.key(),
        tournament.tournament_id
    );

    Ok(())
}
