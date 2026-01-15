// PDA Account
// 标准的 Ed25519 公钥必须落在椭圆曲线上。但是，PDA 绝对不能有私钥，这意味着它必须落在曲线之外。

// 计算过程如下：

// 程序尝试用 seeds + Program ID 进行哈希计算。

// 检查生成的哈希值是否落在椭圆曲线上。

// 如果落在曲线上（即它拥有理论上的私钥）：这就不符合 PDA 的安全性。

// 使用 Bump：程序会引入一个 bump（初始值为 255），将其加入哈希。如果结果仍在曲线上，就尝试 254，以此类推，直到找到第一个不在曲线上的值。

use anchor_lang::prelude::*;

pub fn create_user_inner(ctx: Context<CreateUserContext>, name: String) -> Result<()> {
    msg!("Create new user");
    *ctx.accounts.user_account = UserState {
        bump: ctx.bumps.user_account,
        user: ctx.accounts.user.key(),
        name,
    };
    Ok(())
}

pub fn close_user_inner(_ctx: Context<CloseUserContext>) -> Result<()> {
    msg!("Close user");
    Ok(())
}

#[derive(Accounts)]
pub struct CreateUserContext<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    /// init: 创建新账户
    ///
    /// payer = user: 由 user 账户支付租金（rent）
    ///
    /// space = UserState::INIT_SPACE: 指定账户空间大小
    ///
    /// seeds: 定义 PDA（Program Derived Address）的种子：
    ///
    /// b"USER": 固定前缀
    ///
    /// user.key().as_ref(): 用户公钥作为动态种子
    ///
    /// bump: 自动寻找有效的 bump 值
    #[account(
        init,
        payer = user,
        space = 8 + UserState::INIT_SPACE,
        seeds = [b"USER",user.key().as_ref()],
        bump
    )]
    pub user_account: Account<'info, UserState>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CloseUserContext<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    /// solidity
    /// see it as create2, we can calculate the pda before creating it
    #[account(
        mut,
        seeds = [
            b"USER",
            user.key().as_ref(),
        ],
        bump = user_account.bump,
        close = user, // close account and return lamports to user
    )]
    pub user_account: Account<'info, UserState>,
}

#[account]
#[derive(InitSpace)] // automatically calculate the space required for the struct
pub struct UserState {
    pub bump: u8,     // 1 byte
    pub user: Pubkey, // 32 bytes
    #[max_len(50)] // set a max length for the string
    pub name: String, // 4 bytes + 50 bytes
}
