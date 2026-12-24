use {
    anchor_lang::prelude::*,
    anchor_spl::{
        associated_token::AssociatedToken,
        metadata::{
            create_metadata_accounts_v3, mpl_token_metadata::types::DataV2,
            CreateMetadataAccountsV3, Metadata,
        },
        token::{Mint, Token, TokenAccount},   
    },
};

pub fn create_pool_inner(
    ctx: Context<CreatePool>,
    token_name: String,
    token_symbol: String,
    token_uri: String,
) -> Result<()> {

    let bump = ctx.bumps.pool_authority;
    let mint_a_key;
    let mint_b_key;
    if ctx.accounts.token_mint_a.key() > ctx.accounts.token_mint_b.key() {
        mint_a_key = ctx.accounts.token_mint_b.key();
        mint_b_key = ctx.accounts.token_mint_a.key();
    } else {
        mint_a_key = ctx.accounts.token_mint_a.key();
        mint_b_key = ctx.accounts.token_mint_b.key();
    }
    
    let signer_seeds: &[&[&[u8]]] = &[&[
        b"pool_authority",
        mint_a_key.as_ref(),
        mint_b_key.as_ref(),
        &[bump],// need to be the last element
    ]];
    msg!("Creating metadata account...");
    create_metadata_accounts_v3(
        CpiContext::new_with_signer(
            ctx.accounts.token_metadata_program.key(),
            CreateMetadataAccountsV3 {
                metadata: ctx.accounts.metadata_account.to_account_info(),
                mint: ctx.accounts.mint_account.to_account_info(),
                mint_authority: ctx.accounts.pool_authority.to_account_info(),
                update_authority: ctx.accounts.payer.to_account_info(),
                payer: ctx.accounts.payer.to_account_info(),
                system_program: ctx.accounts.system_program.to_account_info(),
                rent: ctx.accounts.rent.to_account_info(),
            },
            signer_seeds,
        ),
        DataV2 {
            name: token_name,
            symbol: token_symbol,
            uri: token_uri,
            seller_fee_basis_points: 0,
            creators: None,
            collection: None,
            uses: None,
        },
        false, // Is mutable
        true,  // Update authority is signer
        None,  // Collection details
    )?;
    msg!("Metadata account created successfully.");
    ctx.accounts.swap_pool.token_mint_a = ctx.accounts.token_mint_a.key();
    ctx.accounts.swap_pool.token_mint_b = ctx.accounts.token_mint_b.key();
    ctx.accounts.swap_pool.fee_to = ctx.accounts.fee_to.as_ref().map(|acc| acc.key());
    Ok(())
}

#[derive(Accounts)]
pub struct CreatePool<'info> {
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
        constraint = token_mint_a.key() < token_mint_b.key() @ SwapError::InvalidTokenOrder
    )]
    pub pool_authority: UncheckedAccount<'info>,

    /// CHECK: Validate address by deriving pda。 Create metadata_account without the help of anchor.
    #[account(
        mut,
        // Metaplex 官方规定的算法
        seeds = [b"metadata", token_metadata_program.key().as_ref(), mint_account.key().as_ref()],
        bump,
        // 显式指定派生源为 Metaplex 程序
        seeds::program = token_metadata_program.key(),
    )]
    pub metadata_account: UncheckedAccount<'info>,

    // todo:: token_a and token_b should be sorted
    #[account(
        init,
        payer = payer,
        seeds = [ 
            b"swap_mint", 
            token_mint_a.key().as_ref(),
            token_mint_b.key().as_ref(),
        ],
        bump,  
        mint::decimals = 9,
        mint::authority = pool_authority.key(),
        constraint = token_mint_a.key() < token_mint_b.key() @ SwapError::InvalidTokenOrder
    )]
    pub mint_account:  Account<'info, Mint>,

    #[account(
        init,
        payer = payer,
        space = 8 + SwapPool::INIT_SPACE,
        seeds = [ 
            b"swap_pool", 
            token_mint_a.key().as_ref(),
            token_mint_b.key().as_ref(),
        ],
        bump,  
        constraint = token_mint_a.key() < token_mint_b.key() @ SwapError::InvalidTokenOrder
    )]
    pub swap_pool:  Account<'info, SwapPool>,

    #[account(
        init,
        payer = payer,
        associated_token::mint = token_mint_a,
        associated_token::authority = swap_pool,
    )]
    pub token_account_a: Account<'info, TokenAccount>,

    #[account(
        init,
        payer = payer,
        associated_token::mint = token_mint_b,
        associated_token::authority = swap_pool,
    )]
    pub token_account_b: Account<'info, TokenAccount>,

    /// This account holds the "locked" tokens to prevent k=0
    #[account(
        init,
        payer = payer,
        associated_token::mint = mint_account,
        associated_token::authority = swap_pool, // Owned by the program
    )]
    pub locked_liquidity_vault: Account<'info, TokenAccount>,

    /// CHECK: fee to account
    pub fee_to: Option<UncheckedAccount<'info>>,

    pub token_metadata_program: Program<'info, Metadata>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
    pub associated_token_program: Program<'info, AssociatedToken>,
}

#[account]
#[derive(InitSpace)] 
#[derive(Default)]
pub struct SwapPool {
    pub token_mint_a: Pubkey,
    pub token_mint_b: Pubkey,
    pub reserve_a: u64,
    pub reserve_b: u64,
    pub price_a_cumulative_last: u128,
    pub price_b_cumulative_last: u128,
    pub block_timestamp_last: i64,
    pub k_last: u64,
    pub fee_to: Option<Pubkey>,
}


#[error_code]
pub enum SwapError {
    #[msg("Invalid token order")]
    InvalidTokenOrder,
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