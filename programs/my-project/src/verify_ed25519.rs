use anchor_lang::prelude::*;
use anchor_lang::solana_program::sysvar::instructions::load_instruction_at_checked;
// use anchor_lang::solana_program;
use crate::data_account::NewAccount;
use solana_sdk_ids::ed25519_program;

pub fn process_secure_action(ctx: Context<SecureAction>, data: u64) -> Result<()> {
    // 1. Get the instruction at index 0 (the Ed25519 check)
    let ed25519_ix = load_instruction_at_checked(
        0, 
        &ctx.accounts.instructions_sysvar
    )?;

    // 2. Verify it's actually the Ed25519 program
    require!(
        ed25519_ix.program_id.as_array() == &ed25519_program::ID.to_bytes(),
        ErrorCode::InvalidProgramId
    );

    // 3. Inspect ed25519_ix.data to ensure the message signed 
    ctx.accounts.new_account.data = data;
    msg!("Changed data to: {}!", data);
    Ok(())
}

// for each account, we need to specify the account type and the account address in the tests
#[derive(Accounts)]
pub struct SecureAction<'info> {
    /// CHECK: Instructions Sysvar address check
    #[account(address = anchor_lang::solana_program::sysvar::instructions::ID)]
    pub instructions_sysvar: AccountInfo<'info>,

    #[account(init_if_needed, payer = signer, space = 8 + 8)]
    pub new_account: Account<'info, NewAccount>,

    #[account(mut)]
    pub signer: Signer<'info>,

    pub system_program: Program<'info, System>,
}
