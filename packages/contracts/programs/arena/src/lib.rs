use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("ArenaXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX");

#[program]
pub mod arena {
    use super::*;

    pub fn create_tournament(
        ctx: Context<CreateTournament>,
        tournament_id: u64,
        entry_fee: u64,
        max_agents: u16,
    ) -> Result<()> {
        instructions::create_tournament::handler(ctx, tournament_id, entry_fee, max_agents)
    }

    pub fn register_agent(ctx: Context<RegisterAgent>) -> Result<()> {
        instructions::register_agent::handler(ctx)
    }

    pub fn record_match(
        ctx: Context<RecordMatch>,
        match_id: u64,
        stake: u64,
        game_mode: u8,
        round: u16,
    ) -> Result<()> {
        instructions::record_match::handler(ctx, match_id, stake, game_mode, round)
    }

    pub fn eliminate_agent(ctx: Context<EliminateAgent>) -> Result<()> {
        instructions::eliminate_agent::handler(ctx)
    }

    pub fn distribute_prizes(ctx: Context<DistributePrizes>) -> Result<()> {
        instructions::distribute_prizes::handler(ctx)
    }
}
