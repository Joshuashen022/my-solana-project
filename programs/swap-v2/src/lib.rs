use anchor_lang::prelude::*;

declare_id!("5594uyd25SaSWj7ZXNGntpva6TD8gp6YWnJHw8gFWWbV");

#[program]
pub mod swap_v2 {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
