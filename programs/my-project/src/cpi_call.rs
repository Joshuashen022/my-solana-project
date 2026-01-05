use anchor_lang::prelude::*;
// call lever program form `idls/lever.json` file
declare_program!(lever);
use lever::accounts::PowerStatus;
use lever::cpi::accounts::SwitchPower;
use lever::cpi::switch_power;
use lever::program::Lever;

#[derive(Accounts)]
pub struct PullLever<'info> {
    #[account(
        mut,
        owner = lever_program.key()
    )]
    pub power: Account<'info, PowerStatus>,
    pub lever_program: Program<'info, Lever>,
}

pub fn pull_lever_inner(ctx: Context<PullLever>, name: String) -> Result<()> {
    let cpi_ctx = CpiContext::new(
        ctx.accounts.lever_program.to_account_info(),
        SwitchPower {
            power: ctx.accounts.power.to_account_info(),
        },
    );
    switch_power(cpi_ctx, name)?;
    Ok(())
}
