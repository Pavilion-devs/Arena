use anchor_lang::prelude::*;
use crate::state::{Tournament, TournamentStatus, AgentEntry, AgentStatus};
use crate::errors::ArenaError;

#[derive(Accounts)]
pub struct EliminateAgent<'info> {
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
        seeds = [b"agent", tournament.key().as_ref(), agent_entry.wallet.as_ref()],
        bump = agent_entry.bump,
        constraint = agent_entry.tournament == tournament.key(),
        constraint = agent_entry.status == AgentStatus::Active @ ArenaError::AgentNotActive,
    )]
    pub agent_entry: Account<'info, AgentEntry>,
}

pub fn handler(ctx: Context<EliminateAgent>) -> Result<()> {
    let tournament = &mut ctx.accounts.tournament;
    let agent_entry = &mut ctx.accounts.agent_entry;

    // Eliminate the agent
    agent_entry.status = AgentStatus::Eliminated;
    agent_entry.balance = 0;

    // Decrement active agents
    tournament.active_agents = tournament.active_agents.checked_sub(1).unwrap();

    msg!(
        "Agent {} eliminated from tournament {}",
        agent_entry.wallet,
        tournament.tournament_id
    );

    Ok(())
}
