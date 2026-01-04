// use anchor_lang::prelude::*;
// use solana_program::sysvar::instructions::load_instruction_at_checked;

// pub fn process_secure_action(ctx: Context<SecureAction>) -> Result<()> {
//     // 1. Get the instruction at index 0 (the Ed25519 check)
//     let ed25519_ix = load_instruction_at_checked(
//         0, 
//         &ctx.accounts.instructions_sysvar
//     )?;

//     // 2. Verify it's actually the Ed25519 program
//     require_keys_eq!(ed25519_ix.program_id, solana_program::ed25519_program::ID);

//     // 3. Inspect ed25519_ix.data to ensure the message signed 
//     // matches the arguments passed to this function.
    
//     Ok(())
// }

// #[derive(Accounts)]
// pub struct SecureAction<'info> {
//     /// CHECK: Instructions Sysvar address check
//     #[account(address = solana_program::sysvar::instructions::ID)]
//     pub instructions_sysvar: AccountInfo<'info>,
// }