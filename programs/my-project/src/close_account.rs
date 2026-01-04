use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)] // automatically calculate the space required for the struct
pub struct UserState {
    pub bump: u8,     // 1 byte
    pub user: Pubkey, // 32 bytes
    #[max_len(50)] // set a max length for the string
    pub name: String, // 4 bytes + 50 bytes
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
        space = UserState::INIT_SPACE,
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