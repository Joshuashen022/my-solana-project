
use anchor_lang::prelude::*;
use account_data::*;
use close_account::*;

declare_id!("9AEX5r55JQxpqHYmzH9RnQV9rerXvJDDc5EeRhaymak3");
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

pub mod close_account{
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

        #[account(
        init,
        payer = user,
        space = UserState::INIT_SPACE,
        seeds = [
            b"USER",
            user.key().as_ref(),
        ],
        bump
        )]
        pub user_account: Account<'info, UserState>,
        pub system_program: Program<'info, System>,
    }

    #[derive(Accounts)]
    pub struct CloseUserContext<'info> {
        #[account(mut)]
        pub user: Signer<'info>,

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

#[program]
mod my_project {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, data: u64) -> Result<()> {
        ctx.accounts.new_account.data = data;
        msg!("Changed data to: {}!", data);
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


}

// https://docs.rs/anchor-lang/0.31.1/anchor_lang/attr.account.html
#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = signer, space = 8 + 8)]
    pub new_account: Account<'info, NewAccount>,
    #[account(mut)]
    pub signer: Signer<'info>,
    pub system_program: Program<'info, System>,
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
