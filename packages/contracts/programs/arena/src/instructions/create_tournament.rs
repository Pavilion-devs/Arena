use anchor_lang::prelude::*;
use crate::state::{Tournament, TournamentStatus};

#[derive(Accounts)]
#[instruction(tournament_id: u64)]
pub struct CreateTournament<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init,
        payer = authority,
        space = Tournament::INIT_SPACE,
        seeds = [b"arena", tournament_id.to_le_bytes().as_ref()],
        bump,
    )]
    pub tournament: Account<'info, Tournament>,

    /// CHECK: Treasury PDA that holds SOL for the tournament. Validated by seeds.
    #[account(
        mut,
        seeds = [b"treasury", tournament_id.to_le_bytes().as_ref()],
        bump,
    )]
    pub treasury: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<CreateTournament>,
    tournament_id: u64,
    entry_fee: u64,
    max_agents: u16,
) -> Result<()> {
    let tournament = &mut ctx.accounts.tournament;
    let clock = Clock::get()?;

    tournament.authority = ctx.accounts.authority.key();
    tournament.tournament_id = tournament_id;
    tournament.entry_fee = entry_fee;
    tournament.prize_pool = 0;
    tournament.max_agents = max_agents;
    tournament.registered_agents = 0;
    tournament.active_agents = 0;
    tournament.current_round = 0;
    tournament.status = TournamentStatus::Pending;
    tournament.champion = None;
    tournament.created_at = clock.unix_timestamp;
    tournament.bump = ctx.bumps.tournament;

    msg!(
        "Tournament {} created with entry_fee={} max_agents={}",
        tournament_id,
        entry_fee,
        max_agents
    );

    Ok(())
}
