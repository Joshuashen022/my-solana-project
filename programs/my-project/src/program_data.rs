use anchor_lang::prelude::*;

pub fn initialize_program_data_inner(ctx: Context<InitializeProgramData>, fee_recipient: Pubkey) -> Result<()> {

    let program_data_info = &ctx.accounts.program_data;
    
    require!(
        program_data_info.owner == &bpf_loader_upgradeable::id(),
        ErrorCode::AccountNotProgramData
    );
    let data = program_data_info.try_borrow_data()?;

    let program_data = ProgramData::try_deserialize_unchecked(&mut &data[..])?;
    msg!("Program data: {:?}", program_data.upgrade_authority_address);
    // todo:: test this in real test net.
    require!(
        program_data.upgrade_authority_address == Some(ctx.accounts.admin.key()),
        ErrorCode::AccountNotProgramData
    );

    msg!("Initializing swap v2 with fee recipient: {:?}", fee_recipient);
    ctx.accounts.swap_v2_config.admin = ctx.accounts.admin.key();
    ctx.accounts.swap_v2_config.fee_recipient = fee_recipient;
    Ok(())
}

#[derive(Accounts)]
pub struct InitializeProgramData<'info> {
    #[account(mut)]
    pub admin : Signer<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + SwapV2Config::INIT_SPACE,
        seeds = [b"swap_v2", admin.key().as_ref()],
        bump,
    )]
    pub swap_v2_config: Account<'info, SwapV2Config>,


    /// CHECK: do this inside the program
    pub program_data: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}


#[account]
#[derive(InitSpace)]
pub struct SwapV2Config {
    pub admin: Pubkey,
    pub fee_recipient: Pubkey,
}