mod verify_ed25519;

use account_data::*;
use anchor_lang::prelude::*;
use close_account::*;
use favorite::*;
use solana_program::blake3;

declare_id!("GhT9px93wzhk8TB9rjP5jMntfzvBrrbaNyUByDcM9SHR");
declare_program!(lever);
use lever::accounts::PowerStatus;
use lever::cpi::accounts::SwitchPower;
use lever::cpi::switch_power;
use lever::program::Lever;

#[program]
mod my_project {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, data: u64) -> Result<()> {
        ctx.accounts.new_account.data = data;
        msg!("Changed data to: {}!", data);
        Ok(())
    }
    pub fn increment(ctx: Context<Increments>) -> Result<()> {
        let program_id = ctx.program_id;
        let signer_public_key = ctx.accounts.signer.key();
        msg!(
            "User {signer_public_key} call from {program_id}, to increase",
        );

        ctx.accounts.new_account.data = ctx.accounts.new_account.data.checked_add(1).unwrap();
        Ok(())
    }
    pub fn create_address_info(
        ctx: Context<CreateAddressInfo>,
        name: String,
        house_number: u8,
        street: String,
        city: String,
    ) -> Result<()> {
        create_address_info_inner(ctx, name, house_number, street, city)
    }

    pub fn check_address_info(
        _ctx: Context<CreateAddressInfo>,
        _name: String,
        _house_number: u8,
        _street: String,
        _city: String,
    ) -> Result<()> {
        if _street == "" {
            msg!("_street is empty");
            return err!(MyError::ZeroValue);
        }

        if &_name == "" {
            msg!("Name is empty");
            return err!(MyError::ZeroValue1);
        }

        if &_house_number == &0 {
            msg!("house_number is empty");
            return err!(MyError::ZeroValue2);
        }
        Ok(())
    }

    pub fn create_user(ctx: Context<CreateUserContext>, name: String) -> Result<()> {
        msg!("Create new user");
        *ctx.accounts.user_account = UserState {
            bump: ctx.bumps.user_account,
            user: ctx.accounts.user.key(),
            name,
        };
        Ok(())
    }

    pub fn close_user(_ctx: Context<CloseUserContext>) -> Result<()> {
        Ok(())
    }

    pub fn pull_lever(ctx: Context<PullLever>, name: String) -> Result<()> {
        let cpi_ctx = CpiContext::new(
            ctx.accounts.lever_program.to_account_info(),
            SwitchPower {
                power: ctx.accounts.power.to_account_info(),
            },
        );
        switch_power(cpi_ctx, name)?;
        Ok(())
    }

    pub fn set_favorites(
        context: Context<SetFavorites>,
        number: u64,
        color: String,
        hobbies: Vec<String>,
    ) -> Result<()> {
        msg!("Greetings from {}", context.program_id);
        let user_public_key = context.accounts.user.key();
        msg!(
            "User {user_public_key}'s favorite number is {number}, favorite color is: {color}, and their hobbies are {hobbies:?}",
        );

        context.accounts.favorites.set_inner(Favorites {
            number,
            color,
            hobbies,
        });
        Ok(())
    }

    // Read-only: Compute hash without storing (use with simulate)
    pub fn compute_hash_only(_ctx: Context<ComputeHashOnly>, data: Vec<u8>) -> Result<()> {
        // Compute BLAKE3 hash
        let hash = blake3::hash(&data);

        // Emit hash in logs (can be read from simulation)
        msg!("{:?}", hash.to_bytes());
        msg!("Data length: {} bytes", data.len());

        Ok(())
    }

    // pub fn verify_signature(
    //     ctx: Context<ComputeHashOnly>,
    //     message: Vec<u8>,
    //     signature: [u8; 64],
    //     signer_pubkey: Pubkey,
    // ) -> Result<()> {
    //     // 方法 1: 直接在程序中验证
    //     let is_valid = verify_ed25519(
    //         &signature,
    //         signer_pubkey.as_ref(),
    //         &message,
    //     )?;
        
    //     require!(is_valid, ErrorCode::InvalidSignature);
        
    //     msg!("Signature verified successfully!");
    //     msg!("Signer: {}", signer_pubkey);
        
    //     Ok(())
    // }
}

pub mod account_data {
    use anchor_lang::prelude::*;
    pub const ANCHOR_DISCRIMINATOR_SIZE: usize = 8;

    // see more at https://www.anchor-lang.com/docs/references/account-constraints
    #[derive(Accounts)]
    pub struct CreateAddressInfo<'info> {
        #[account(mut)]
        payer: Signer<'info>,

        #[account(
            init,
            payer = payer,
            space = ANCHOR_DISCRIMINATOR_SIZE + AddressInfo::INIT_SPACE,
        )]
        address_info: Account<'info, AddressInfo>,
        system_program: Program<'info, System>,
    }

    pub fn create_address_info_inner(
        ctx: Context<CreateAddressInfo>,
        name: String,
        house_number: u8,
        street: String,
        city: String,
    ) -> Result<()> {
        *ctx.accounts.address_info = AddressInfo {
            name,
            house_number,
            street,
            city,
        };
        Ok(())
    }

    #[account]
    #[derive(InitSpace)] // automatically calculate the space required for the struct
    pub struct AddressInfo {
        #[max_len(50)] // set a max length for the string
        pub name: String, // 4 bytes + 50 bytes
        pub house_number: u8, // 1 byte
        #[max_len(50)]
        pub street: String, // 4 bytes + 50 bytes
        #[max_len(50)]
        pub city: String, // 4 bytes + 50 bytes
    }
}

pub mod close_account {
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
}

pub mod favorite{
    use anchor_lang::prelude::*;
    pub const ANCHOR_DISCRIMINATOR_SIZE: usize = 8;
    // What we will put inside the Favorites PDA
    #[account]
    #[derive(InitSpace)]
    pub struct Favorites {
        pub number: u64,

        #[max_len(50)]
        pub color: String,

        #[max_len(5, 50)]
        pub hobbies: Vec<String>,
    }
    // When people call the set_favorites instruction, they will need to provide the accounts that will be modifed. This keeps Solana fast!
    #[derive(Accounts)]
    pub struct SetFavorites<'info> {
        #[account(mut)]
        pub user: Signer<'info>,

        #[account(
            init_if_needed,
            payer = user,
            space = ANCHOR_DISCRIMINATOR_SIZE + Favorites::INIT_SPACE,
            seeds=[b"favorites", user.key().as_ref()],
            bump
        )]
        pub favorites: Account<'info, Favorites>,

        pub system_program: Program<'info, System>,
    }
}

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
    data: u64,
}

#[error_code]
pub enum MyError {
    #[msg("zero value")]
    ZeroValue,
    #[msg("zero value1")]
    ZeroValue1,
    #[msg("zero value2")]
    ZeroValue2,
}

#[derive(Accounts)]
pub struct PullLever<'info> {
    #[account(mut)]
    pub power: Account<'info, PowerStatus>,
    pub lever_program: Program<'info, Lever>,
}

#[derive(Accounts)]
pub struct ComputeHashOnly<'info> {
    pub user: Signer<'info>,
}
