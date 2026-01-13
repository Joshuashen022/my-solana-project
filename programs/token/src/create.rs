// create an ERC20 or ERC721 token
use {
    anchor_lang::prelude::*,
    anchor_spl::{
        metadata::{
            create_metadata_accounts_v3, mpl_token_metadata::types::DataV2,
            CreateMetadataAccountsV3, Metadata,
        },
        token::{Mint, Token},
    },
};

pub fn create_token_inner(
    ctx: Context<CreateToken>,
    _token_decimals: u8,
    token_name: String,
    token_symbol: String,
    token_uri: String,
) -> Result<()> {
    msg!("Creating metadata account...");
    msg!(
        "Metadata account address: {}",
        &ctx.accounts.metadata_account.key()
    );

    // Cross Program Invocation (CPI)
    // Invoking the create_metadata_account_v3 instruction on the token metadata program
    create_metadata_accounts_v3(
        CpiContext::new(
            ctx.accounts.token_metadata_program.to_account_info(),
            CreateMetadataAccountsV3 {
                metadata: ctx.accounts.metadata_account.to_account_info(),
                mint: ctx.accounts.mint_account.to_account_info(),
                mint_authority: ctx.accounts.payer.to_account_info(),
                update_authority: ctx.accounts.payer.to_account_info(),
                payer: ctx.accounts.payer.to_account_info(),
                system_program: ctx.accounts.system_program.to_account_info(),
                rent: ctx.accounts.rent.to_account_info(),
            },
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

    msg!("Token mint created successfully.");

    Ok(())
}

#[derive(Accounts)]
#[instruction(_token_decimals: u8)]
pub struct CreateToken<'info> {
    // 在 Anchor 中，如果你使用 UncheckedAccount，必须在它上方写一行以 /// CHECK: 开头的注释。
    // 这是 Anchor 的强制规范，目的是提醒开发者：“我知道这个账户没经过类型检查，
    // 但我已经手动通过 seeds 验证了它的安全性”。
    // metadata account store the token metadata: name, symbol, uri (display info)
    /// CHECK: Validate address by deriving pda
    #[account(
        mut,
        // Metaplex 官方规定的算法
        seeds = [b"metadata", token_metadata_program.key().as_ref(), mint_account.key().as_ref()],
        bump,
        // 显式指定派生源为 Metaplex 程序
        seeds::program = token_metadata_program.key(),
    )]
    pub metadata_account: UncheckedAccount<'info>,
    // Create new mint account
    // mint account store the token metadata
    // mint_account store the token supply: critical data
    // this might be better set as PDA.
    #[account(
        // 创建新的 Mint 账户
        //1.调用系统程序创建账户。
        //2.分配 Mint 结构所需的空间（82 字节）。
        //3.将账户的所有权（Owner）移交给 Token Program
        init,
        // 创建账户所需的租金从 payer 账户中扣除
        payer = payer,
        mint::decimals = _token_decimals,
        // 将 Payer 设为该代币的管理员，只有他能铸造（Mint）这个代币
        mint::authority = payer.key(), // owner = msg.sender
    )]
    pub mint_account: Account<'info, Mint>,
    
    #[account(mut)]
    pub payer: Signer<'info>,
    
    // Helper Programs
    // Solana 上的操作通常涉及多个底层程序，必须在结构体中声明：
    pub token_metadata_program: Program<'info, Metadata>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}