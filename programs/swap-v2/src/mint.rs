use {
    anchor_lang::prelude::*,
    anchor_spl::{
        associated_token::AssociatedToken,
        token::{mint_to, Mint, MintTo, Token, TokenAccount},
    },
};
use primitive_types::U256;
use anchor_lang::solana_program::pubkey::Pubkey;
use super::SwapPool;

const MIN_LIQUIDITY: u64 = 1000;
const SCALING_FACTOR: u128 = 2_u128.pow(112);

pub fn mint_liquidity_inner(ctx: Context<MintLiquidity>) -> Result<()> {
    let reserve_a: u64 = ctx.accounts.swap_pool.reserve_a;
    let reserve_b: u64 = ctx.accounts.swap_pool.reserve_b;

    let balance_a: u64 = ctx.accounts.token_account_a.amount;
    let balance_b: u64 = ctx.accounts.token_account_b.amount;

    let amount_a = balance_a - reserve_a;
    let amount_b = balance_b - reserve_b;
    
    let total_supply: u64 = ctx.accounts.mint_account.supply;
    let fee_on;
    let k_last = ctx.accounts.swap_pool.k_last;
    if ctx.accounts.swap_pool.fee_to.is_some() {
        fee_on = true;
        if ctx.accounts.fee_to.is_none(){
            return Err(SwapError::FeeToAccountNotFound.into());
        }
        if ctx.accounts.fee_to.as_ref().unwrap().key() != ctx.accounts.swap_pool.fee_to.as_ref().unwrap().key(){
            return Err(SwapError::FeeToAccountNotFound.into());
        }
        if k_last != 0 {
            let root_k = integer_sqrt((reserve_a * reserve_b) as u128) as u64;
            let root_k_last = integer_sqrt(k_last as u128) as u64;
            if root_k > root_k_last {
                let numerator = total_supply.checked_mul(
                    root_k.checked_sub(root_k_last).unwrap()
                ).unwrap();
                let denominator = root_k
                    .checked_mul(5)
                    .unwrap()
                    .checked_add(root_k_last)
                    .unwrap();
                let liquidity = numerator.checked_div(denominator).unwrap();
                if liquidity > 0 {
                    mint_to(
                        CpiContext::new(
                            ctx.accounts.token_program.to_account_info(),
                            MintTo {
                                mint: ctx.accounts.mint_account.to_account_info(),
                                to: ctx.accounts.fee_to.as_ref().unwrap().to_account_info(),
                                authority: ctx.accounts.swap_pool.to_account_info(),
                            },
                        ),
                        liquidity,
                    )?;
                }
            }
        }
    } else{
        fee_on = false;
        if k_last != 0 {
            ctx.accounts.swap_pool.k_last = 0;
        }
    }

    let liquidity: u64;
    if total_supply == 0 {
        let liquidity_sqrt = integer_sqrt((amount_a * amount_b) as u128) as u64;
        
        require!(liquidity_sqrt >= MIN_LIQUIDITY, SwapError::MinLiquidityNotMet);
        liquidity = liquidity_sqrt - MIN_LIQUIDITY;

        mint_to(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: ctx.accounts.mint_account.to_account_info(),
                    to: ctx.accounts.locked_liquidity_vault.to_account_info(),
                    authority: ctx.accounts.swap_pool.to_account_info(),
                },
            ),
            MIN_LIQUIDITY,
        )?;
    } else {
        let liq_a = amount_a * total_supply / reserve_a;
        let liq_b = amount_b * total_supply / reserve_b;
        if liq_a > liq_b {
            liquidity = liq_b;
        } else {
            liquidity = liq_a;
        }
    }

    require!(liquidity > 0, SwapError::InsufficientLiquidity);
    mint_to(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            MintTo {
                mint: ctx.accounts.mint_account.to_account_info(),
                to: ctx.accounts.to_token_account.to_account_info(),
                authority: ctx.accounts.swap_pool.to_account_info(),
            },
        ),
        liquidity,
    )?;
    let clock = Clock::get()?;
    let current_timestamp = clock.unix_timestamp; 
    let time_delta = current_timestamp - ctx.accounts.swap_pool.block_timestamp_last;
    require!(time_delta >= 0, SwapError::InvalidTimeDelta); // overflow is not considered
    if time_delta > 0 && reserve_a > 0 && reserve_b > 0 {
        ctx.accounts.swap_pool.price_a_cumulative_last += 
            get_cumulative_price(reserve_a, reserve_b)? * time_delta as u128;  
        ctx.accounts.swap_pool.price_b_cumulative_last += 
            get_cumulative_price(reserve_b, reserve_a)? * time_delta as u128;
    }
    ctx.accounts.swap_pool.reserve_a = balance_a;
    ctx.accounts.swap_pool.reserve_b = balance_b;
    ctx.accounts.swap_pool.block_timestamp_last = current_timestamp;
    if fee_on {
        ctx.accounts.swap_pool.k_last = reserve_a.checked_mul(reserve_b).unwrap();
    }
    Ok(())
}


#[error_code]
pub enum SwapError {
    #[msg("Fee to account not found")]
    FeeToAccountNotFound,
    #[msg("Minimum liquidity not met")]
    MinLiquidityNotMet,
    #[msg("Insufficient liquidity")]
    InsufficientLiquidity,
    #[msg("Invalid time delta")]
    InvalidTimeDelta,
    #[msg("Arithmetic overflow")]
    ArithmeticOverflow,
}


#[derive(Accounts)]
pub struct MintLiquidity<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    // #[account(mut)]
    pub token_mint_a: Account<'info, Mint>,

    // #[account(mut)]
    pub token_mint_b: Account<'info, Mint>,

    /// CHECK: Read only authority
    #[account(
        seeds = [
            b"pool_authority",
            token_mint_a.key().as_ref(),
            token_mint_b.key().as_ref(),
        ],
        bump,
        constraint = token_mint_a.key() < token_mint_b.key()
    )]
    pub pool_authority: AccountInfo<'info>,

    #[account(
        mut,
        seeds = [ 
            b"swap_mint", 
            token_mint_a.key().as_ref(),
            token_mint_b.key().as_ref(),
        ],
        bump,  
        mint::decimals = 9,
        mint::authority = pool_authority.key(),
        constraint = token_mint_a.key() < token_mint_b.key()
    )]
    pub mint_account:  Account<'info, Mint>,

    #[account(
        mut,
        seeds = [ 
            b"swap_pool", 
            token_mint_a.key().as_ref(),
            token_mint_b.key().as_ref(),
        ],
        bump,  
        constraint = token_mint_a.key() < token_mint_b.key()
    )]
    pub swap_pool: Account<'info, SwapPool>,

    #[account(
        mut,
        associated_token::mint = token_mint_a,
        associated_token::authority = swap_pool,
    )]
    pub token_account_a: Account<'info, TokenAccount>,

    #[account(
        mut,
        associated_token::mint = token_mint_b,
        associated_token::authority = swap_pool,
    )]
    pub token_account_b: Account<'info, TokenAccount>,

    pub to: SystemAccount<'info>,
    pub to_token_account: Account<'info, TokenAccount>,

    /// CHECK: fee to account
    #[account(mut)]
    pub fee_to: Option<UncheckedAccount<'info>>,

    /// This account holds the "locked" tokens to prevent k=0
    #[account(
        mut,
        associated_token::mint = mint_account,
        associated_token::authority = swap_pool,
    )]
    pub locked_liquidity_vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub associated_token_program: Program<'info, AssociatedToken>,
}

pub fn integer_sqrt(value: u128) -> u128 {
    if value < 2 {
        return value;
    }
    let mut x = value / 2;
    let mut y = (x + value / x) / 2;
    while y < x {
        x = y;
        y = (x + value / x) / 2;
    }
    x
}

pub fn get_cumulative_price(reserve_a: u64, reserve_b: u64) -> Result<u128> {
    let x_u256 = U256::from(reserve_a as u128);
    let q112_u256 = U256::from(SCALING_FACTOR);
    
    let result_u256 = x_u256
        .checked_mul(q112_u256)
        .ok_or(SwapError::ArithmeticOverflow)?
        .checked_div(U256::from(reserve_b as u128))
        .ok_or(SwapError::ArithmeticOverflow)?
        .try_into()
        .map_err(|_| SwapError::ArithmeticOverflow)?;

    Ok(result_u256)
}