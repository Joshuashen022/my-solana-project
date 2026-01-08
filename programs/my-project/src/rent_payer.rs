// manually setting payer.
use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};
use anchor_lang::system_program::{create_account, CreateAccount};


#[derive(Accounts)]
pub struct InitRentVault<'info> {
    #[account(mut)]
    payer: Signer<'info>,

    #[account(
        mut,
        seeds = [
            b"rent_vault",
        ],
        bump,
    )]
    rent_vault: SystemAccount<'info>,
    system_program: Program<'info, System>,
}
// Payer (user) -> Rent Vault (PDA)
// When lamports are transferred to a new address (without and existing account),
// An account owned by the system program is created by default
// as long as `fund_lamports` is greater than the minimum balance for rent exemption.
pub fn init_rent_vault_inner(ctx: Context<InitRentVault>, fund_lamports: u64) -> Result<()> {
    transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            Transfer {
                from: ctx.accounts.payer.to_account_info(),
                // also create rent vault account (because it is not existing)
                to: ctx.accounts.rent_vault.to_account_info(),
            }, 
        ),
        fund_lamports,
    )?;
    Ok(())
}

// Rent Vault (PDA) -> New Account (PDA)
#[derive(Accounts)]
pub struct CreateNewAccount<'info> {
    #[account(mut)]
    new_account: Signer<'info>,

    #[account(
        mut,
        seeds = [
            b"rent_vault",
        ],
        bump,
    )]
    rent_vault: SystemAccount<'info>,
    system_program: Program<'info, System>,
}

pub fn create_new_account_inner(ctx: Context<CreateNewAccount>) -> Result<()> {
    // PDA signer seeds
    let signer_seeds: &[&[&[u8]]] = &[&[b"rent_vault", &[ctx.bumps.rent_vault]]];

    // The minimum lamports for rent exemption
    let lamports = (Rent::get()?).minimum_balance(0);

    // Create the new account, transferring lamports from the rent vault to the new account
    create_account(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            CreateAccount {
                from: ctx.accounts.rent_vault.to_account_info(), // From pubkey
                to: ctx.accounts.new_account.to_account_info(),  // To pubkey
            },
        )
        .with_signer(signer_seeds),
        lamports,                           // Lamports
        0,                                  // Space
        &ctx.accounts.system_program.key(), // Owner Program
    )?;
    Ok(())
}