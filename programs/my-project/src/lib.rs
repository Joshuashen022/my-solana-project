mod cpi_call;
mod data_account;
mod dst_data;
mod error_handle;
mod pda_account;
mod program_data;
mod rent_payer;
mod verify_ed25519;

use cpi_call::*;
use data_account::*;
use dst_data::*;
use error_handle::*;
use pda_account::*;
use program_data::*;
use rent_payer::*;
use verify_ed25519::*;

use anchor_lang::prelude::*;
use solana_program::blake3;

declare_id!("FZwoLJq14yB4ZmtmDQqcWNFjTdgg73s3qikY6vjPX3pa");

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

    pub fn update_address_info(
        ctx: Context<UpdateAddressInfo>,
        name: String,
        house_number: u8,
        street: String,
        city: String,
    ) -> Result<()> {
        update_address_info_inner(ctx, name, house_number, street, city)
    }

    pub fn check_address_info(
        _ctx: Context<CreateAddressInfo>,
        _name: String,
        _house_number: u8,
        _street: String,
        _city: String,
    ) -> Result<()> {
        error_handle_inner(_street, _name, _house_number)
    }

    pub fn create_user(ctx: Context<CreateUserContext>, name: String) -> Result<()> {
        create_user_inner(ctx, name)
    }

    pub fn close_user(_ctx: Context<CloseUserContext>) -> Result<()> {
        close_user_inner(_ctx)
    }

    pub fn pull_lever(ctx: Context<PullLever>, name: String) -> Result<()> {
        pull_lever_inner(ctx, name)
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

    pub fn verify_signature(ctx: Context<SecureAction>, data: u64) -> Result<()> {
        verify_ed25519::process_secure_action(ctx, data)
    }

    pub fn init_rent_vault(ctx: Context<InitRentVault>, fund_lamports: u64) -> Result<()> {
        init_rent_vault_inner(ctx, fund_lamports)
    }

    pub fn create_new_account(ctx: Context<CreateNewAccount>) -> Result<()> {
        create_new_account_inner(ctx)
    }

    pub fn initialize_program_data(
        ctx: Context<InitializeProgramData>,
        admin: Pubkey,
    ) -> Result<()> {
        initialize_program_data_inner(ctx, admin)
    }
}

#[derive(Accounts)]
pub struct ComputeHashOnly {}
