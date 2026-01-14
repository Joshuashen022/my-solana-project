use {
    anchor_lang::prelude::*,
    anchor_spl::{
        associated_token::AssociatedToken,
        token::{burn, Burn, Mint, Token, TokenAccount},
    },
};

// 在 Solana SPL Token 标准中，销毁代币的 authority 必须是 代币持有者本人
//或者 获得授权的代理人 (Delegate)。
#[derive(Accounts)]
pub struct BurnToken<'info> {
    #[account(mut)]
    pub from: Signer<'info>, // signature is needed

    #[account(
        mut,
        associated_token::mint = mint_account,
        associated_token::authority = from,
    )]
    pub associated_token_account: Account<'info, TokenAccount>,

    #[account(mut)]
    pub mint_account: Account<'info, Mint>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

pub fn burn_token_inner(ctx: Context<BurnToken>, amount: u64) -> Result<()> {
    msg!("Burning tokens from associated token account...");
    msg!("Burning : {}", &ctx.accounts.mint_account.key());
    msg!(
        "Token Address: {}",
        &ctx.accounts.associated_token_account.key()
    );

    // Invoke the mint_to instruction on the token program
    burn(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Burn {
                mint: ctx.accounts.mint_account.to_account_info(),
                from: ctx.accounts.associated_token_account.to_account_info(),
                authority: ctx.accounts.from.to_account_info(),
            },
        ),
        amount,
    )?;

    msg!("Token burned successfully.");

    Ok(())
}
