mod burn;
mod create;
mod mint;
mod transfer;

use burn::*;
use create::*;
use mint::*;
use transfer::*;
declare_id!("9REyHEafQhtTs4ePs1XRNVmeat7y5yyucUS45Ev1pqKp");

use anchor_lang::prelude::*;

#[program]
pub mod create_token {
    use super::*;

    // token factory
    pub fn create_token(
        ctx: Context<CreateToken>,
        _token_decimals: u8,
        token_name: String,
        token_symbol: String,
        token_uri: String,
    ) -> Result<()> {
        create_token_inner(ctx, _token_decimals, token_name, token_symbol, token_uri)
    }

    pub fn mint_token(ctx: Context<MintToken>, amount: u64) -> Result<()> {
        mint_token_inner(ctx, amount)
    }

    pub fn burn_token(ctx: Context<BurnToken>, amount: u64) -> Result<()> {
        burn_token_inner(ctx, amount)
    }

    pub fn transfer_tokens(
        ctx: Context<TransferTokens>,
        amount: u64,
        decimals: Option<u8>,
    ) -> Result<()> {
        if let Some(decimals) = decimals {
            transfer_tokens_checked_inner(ctx, amount, decimals)
        } else {
            transfer_tokens_inner(ctx, amount)
        }
    }
}
