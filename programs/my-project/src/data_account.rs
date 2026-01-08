use anchor_lang::prelude::*;

// https://docs.rs/anchor-lang/0.31.1/anchor_lang/attr.account.html
#[derive(Accounts)]
pub struct Initialize<'info> {
    /// solidity
    /// mapping(address owner => NewAccount) (with owner signature verified).
    #[account(init_if_needed, payer = signer, space = 8 + 8)]
    pub new_account: Account<'info, NewAccount>,
    /// solidity
    /// msg.sender signature verify.
    #[account(mut)]
    pub signer: Signer<'info>,
    /// Solidity
    /// MyContract newContract = new MyContract(42);
    /// 需要 EVM 分配合约地址(pda in solana)和存储空间
    pub system_program: Program<'info, System>,
}


pub fn initialize_inner(ctx: Context<Initialize>, data: u64) -> Result<()> {
    ctx.accounts.new_account.data = data;
        msg!("Changed data to: {}!", data);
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