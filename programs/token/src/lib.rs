mod burn;
mod create;
mod mint;
mod transfer;

use burn::*;
use create::*;
use mint::*;
use transfer::*;
declare_id!("Fvb56GjtbyA8JbmAuYm7Hv2w2wT1fNcBCXTW1uRGnbbs");

use anchor_lang::prelude::*;

// this is not some simple erc20 token like evm.
// In solana, we can put token issue platform in one program. 
// This program can manage all the tokens created by this program.
// It is like a factory of tokens. Rather than a single token contract.
#[program]
pub mod token {
    use super::*;

    // token factory
    pub fn create_token(
        ctx: Context<CreateToken>,
        _token_decimals: u8,
        token_name: String,
        token_symbol: String,
        token_uri: String,
    ) -> Result<()> {
        create_token_inner(ctx, _token_decimals, token_name, token_symbol, token_uri)
    }

    pub fn mint_token(ctx: Context<MintToken>, amount: u64) -> Result<()> {
        mint_token_inner(ctx, amount)
    }

    pub fn burn_token(ctx: Context<BurnToken>, amount: u64) -> Result<()> {
        burn_token_inner(ctx, amount)
    }

    pub fn transfer_tokens(
        ctx: Context<TransferTokens>,
        amount: u64,
        decimals: Option<u8>,
    ) -> Result<()> {
        if let Some(decimals) = decimals {
            transfer_tokens_checked_inner(ctx, amount, decimals)
        } else {
            transfer_tokens_inner(ctx, amount)
        }
    }
}



// Deploying cluster: https://api.devnet.solana.com
// Upgrade authority: /Users/shenzhiyuan/code/my-creation/my-solana-project/.config/id.json
// Deploying program "token"...
// Program path: /Users/shenzhiyuan/code/my-creation/my-solana-project/target/deploy/token.so...
// Program ID: Fvb56GjtbyA8JbmAuYm7Hv2w2wT1fNcBCXTW1uRGnbbs

// Writing metadata account...
//  ├─ metadata: 8t1MBq9FZsj1spSyMQMF9pTaQRxUobKAYTKRdmpBMbGD
//  ├─ program: Fvb56GjtbyA8JbmAuYm7Hv2w2wT1fNcBCXTW1uRGnbbs
//  └─ seed: idl

// [Success] Operation executed successfully
// IDL initialized.
// ✓ Idl metadata created/updated
// Deploy success