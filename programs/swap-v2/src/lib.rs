mod initialize;
mod create_pool;
mod mint;
// mod create_pool_example;

use initialize::*;
use create_pool::*;
use mint::*;
// use create_pool_example::*;
use anchor_lang::prelude::*;

declare_id!("5594uyd25SaSWj7ZXNGntpva6TD8gp6YWnJHw8gFWWbV");

// const MINIMUM_LIQUIDITY: u64 = 1000; // 1 SOL

#[program]
pub mod swap_v2 {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, fee_recipient: Pubkey) -> Result<()> {
        initialize_inner(ctx, fee_recipient)
    }

    pub fn set_fee_recipient(ctx: Context<SetFeeRecipient>, fee_recipient: Pubkey) -> Result<()> {
        set_fee_recipient_inner(ctx, fee_recipient)
    }

    pub fn create_pool(ctx: Context<CreatePool>, token_name: String, token_symbol: String, token_uri: String, fee_to: Option<Pubkey>) -> Result<()> {
        create_pool_inner(ctx, token_name, token_symbol, token_uri, fee_to)
    }

    pub fn mint_liquidity(ctx: Context<MintLiquidity>) -> Result<()> {
        mint_liquidity_inner(ctx)
    }
}
