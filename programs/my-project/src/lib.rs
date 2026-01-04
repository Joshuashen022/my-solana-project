mod data_account;
mod dst_data;
mod verify_ed25519;
mod rent_payer;
mod close_account;
mod pda_account;


use close_account::*;
use pda_account::*;
use rent_payer::*;
use data_account::*;
use dst_data::*;


use anchor_lang::prelude::*;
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
        initialize_inner(ctx, data)
    }
    pub fn increment(ctx: Context<Increments>) -> Result<()> {
        increment_inner(ctx)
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
        ctx: Context<SetFavorites>,
        number: u64,
        color: String,
        hobbies: Vec<String>,
    ) -> Result<()> {
        set_favorites_inner(ctx, number, color, hobbies)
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

    pub fn init_rent_vault(ctx: Context<InitRentVault>, fund_lamports: u64) -> Result<()> {
        init_rent_vault_inner(ctx, fund_lamports)
    }

    pub fn create_new_account(ctx: Context<CreateNewAccount>) -> Result<()> {
        create_new_account_inner(ctx)
    }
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
