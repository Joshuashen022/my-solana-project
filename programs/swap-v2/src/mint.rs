use {
    anchor_lang::prelude::*,
    anchor_spl::{
        associated_token::AssociatedToken,
        token::{mint_to, Mint, MintTo, Token, TokenAccount},
    },
};
use super::SwapPool;

#[derive(Accounts)]
pub struct MintLiquidity<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    pub token_mint_a: Account<'info, Mint>,
    pub token_mint_b: Account<'info, Mint>,

    pub swap_pool: Account<'info, SwapPool>,

    #[account(
        init_if_needed,
        payer = payer,
        associated_token::mint = token_mint_a,
        associated_token::authority = swap_pool,
    )]
    pub token_account_a: Account<'info, TokenAccount>,

    #[account(
        init_if_needed,
        payer = payer,
        associated_token::mint = token_mint_b,
        associated_token::authority = swap_pool,
    )]
    pub token_account_b: Account<'info, TokenAccount>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
}