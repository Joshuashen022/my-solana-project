mod initialize;

use initialize::*;

use anchor_lang::prelude::*;

declare_id!("5594uyd25SaSWj7ZXNGntpva6TD8gp6YWnJHw8gFWWbV");

#[program]
pub mod swap_v2 {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, fee_recipient: Pubkey) -> Result<()> {
        initialize_inner(ctx, fee_recipient)
    }

    pub fn set_fee_recipient(ctx: Context<SetFeeRecipient>, fee_recipient: Pubkey) -> Result<()> {
        set_fee_recipient_inner(ctx, fee_recipient)
    }
}
