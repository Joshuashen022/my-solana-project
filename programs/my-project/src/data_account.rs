use anchor_lang::prelude::*;

// https://docs.rs/anchor-lang/0.31.1/anchor_lang/attr.account.html
#[derive(Accounts)]
pub struct Initialize<'info> {
    /// Target data account: Used for persistent storage of business state.
    #[account(
        // Idempotent creation: Executes System Program's three-step process if account doesn't exist;
        // otherwise loads the existing account directly.
        init_if_needed,
        // Fee payer: Rent-exempt deposit required for account creation is deducted from this account.
        payer = signer,
        // Space allocation: 8 bytes (Anchor discriminator) + 8 bytes (your business data).
        // Once space is determined, the rent amount is fixed.
        space = 8 + 8
    )]
    pub new_account: Account<'info, NewAccount>,

    /// Transaction initiator: Must be a signer, with sufficient balance to cover rent and transaction fees.
    #[account(mut)]
    pub signer: Signer<'info>,

    /// System Program: Solana's official pre-deployed program (address: 1111...1111).
    /// It serves as the "factory" for creating all accounts. Anchor internally calls it via CPI for:
    /// 1. Create Account: Registers the public key on-chain.
    ///     a. For Keypair addresses: System Program verifies the address hasn't been used before.
    ///     b. For PDA: System Program validates the derived seeds and bump.
    /// 2. Transfer Lamports: Executes fund transfer (from Signer wallet → NewAccount balance).
    /// 3. Allocate & Assign:
    ///     a. Allocate: Allocates 16 bytes of contiguous memory.
    ///     b. Assign: Transfers account ownership from System Program to "current program ID".
    /// 4. (Anchor extra step): Writes the hash of the NewAccount struct (Discriminator) into the first 8 bytes,
    ///    ensuring future reads won't confuse data of different types.
    pub system_program: Program<'info, System>,
}


pub fn initialize_inner(ctx: Context<Initialize>, data: u64) -> Result<()> {
    ctx.accounts.new_account.data = data;
    msg!("Changed data to: {}!", data);
    let remain = **ctx.accounts.signer.try_borrow_lamports()?;
    msg!("remain: {}!", remain);
    Ok(())
}


pub fn increment_inner(ctx: Context<Increments>) -> Result<()> {
    let program_id = ctx.program_id;
    let signer_public_key = ctx.accounts.signer.key();
    msg!(
        "User {signer_public_key} call from {program_id}, to increase",
    );

    ctx.accounts.new_account.data = ctx.accounts.new_account.data.checked_add(1).unwrap();
    Ok(())
}

#[derive(Accounts)]
pub struct Increments<'info> {
    #[account(mut)]
    pub new_account: Account<'info, NewAccount>,
    /// solidity
    /// msg.sender signature verify.
    #[account(mut)]
    pub signer: Signer<'info>,
}

#[account]
pub struct NewAccount {
    pub data: u64,
}