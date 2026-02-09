use anchor_lang::prelude::*;
use crate::state::{Tournament, TournamentStatus, AgentEntry, AgentStatus};
use crate::errors::ArenaError;

#[derive(Accounts)]
pub struct DistributePrizes<'info> {
    #[account(
        constraint = authority.key() == tournament.authority @ ArenaError::Unauthorized,
    )]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [b"arena", tournament.tournament_id.to_le_bytes().as_ref()],
        bump = tournament.bump,
        constraint = tournament.status == TournamentStatus::Active @ ArenaError::TournamentNotCompleted,
    )]
    pub tournament: Account<'info, Tournament>,

    #[account(
        mut,
        seeds = [b"agent", tournament.key().as_ref(), champion_entry.wallet.as_ref()],
        bump = champion_entry.bump,
        constraint = champion_entry.tournament == tournament.key(),
        constraint = champion_entry.status == AgentStatus::Active @ ArenaError::AgentNotActive,
    )]
    pub champion_entry: Account<'info, AgentEntry>,

    /// CHECK: Treasury PDA that holds SOL for the tournament. Validated by seeds.
    #[account(
        mut,
        seeds = [b"treasury", tournament.tournament_id.to_le_bytes().as_ref()],
        bump,
    )]
    pub treasury: SystemAccount<'info>,

    /// CHECK: The champion's wallet to receive prize SOL. Validated against champion_entry.wallet.
    #[account(
        mut,
        constraint = champion_wallet.key() == champion_entry.wallet,
    )]
    pub champion_wallet: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<DistributePrizes>) -> Result<()> {
    let tournament = &mut ctx.accounts.tournament;
    let champion_entry = &mut ctx.accounts.champion_entry;

    // Ensure prizes haven't already been distributed
    require!(
        tournament.champion.is_none(),
        ArenaError::PrizesAlreadyDistributed
    );

    let prize_amount = tournament.prize_pool;
    let tournament_id = tournament.tournament_id;

    // Transfer SOL from treasury to champion using treasury PDA signing
    let treasury_bump = ctx.bumps.treasury;
    let tournament_id_bytes = tournament_id.to_le_bytes();
    let signer_seeds: &[&[&[u8]]] = &[&[
        b"treasury",
        tournament_id_bytes.as_ref(),
        &[treasury_bump],
    ]];

    // Transfer all prize pool SOL from treasury to champion
    let treasury_info = ctx.accounts.treasury.to_account_info();
    let champion_wallet_info = ctx.accounts.champion_wallet.to_account_info();

    // Use direct lamport manipulation since treasury is a system account PDA
    // We need to ensure the treasury retains enough for rent exemption or is fully drained
    let rent = Rent::get()?;
    let min_rent = rent.minimum_balance(0);
    let treasury_lamports = treasury_info.lamports();

    // Calculate transferable amount (total lamports minus rent-exempt minimum if needed)
    // Since treasury has no data, if we drain it completely the runtime allows it for PDAs
    let transfer_amount = if treasury_lamports > prize_amount {
        prize_amount
    } else {
        // Transfer everything available above rent exemption, or use invoke_signed for full drain
        treasury_lamports.saturating_sub(min_rent)
    };

    // Use system program transfer with PDA signer for the transfer
    anchor_lang::system_program::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.system_program.to_account_info(),
            anchor_lang::system_program::Transfer {
                from: treasury_info,
                to: champion_wallet_info,
            },
            signer_seeds,
        ),
        transfer_amount,
    )?;

    // Mark tournament as completed and set champion
    tournament.status = TournamentStatus::Completed;
    tournament.champion = Some(champion_entry.wallet);
    champion_entry.status = AgentStatus::Champion;

    msg!(
        "Prizes distributed: {} lamports to champion {} in tournament {}",
        transfer_amount,
        champion_entry.wallet,
        tournament_id
    );

    Ok(())
}
