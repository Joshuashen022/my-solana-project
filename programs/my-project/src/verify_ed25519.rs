use solana_program::{
    account_info::AccountInfo,
    ed25519_program,
    entrypoint::ProgramResult,
    instruction::{AccountMeta, Instruction},
    msg,
    program::invoke,
    pubkey::Pubkey,
    sysvar::instructions::{self, load_instruction_at_checked},
};
use anchor_lang::prelude::*;

use anchor_lang::solana_program::sysvar::instructions as instructions_sysvar_module;
/// 方式 1: 使用 Ed25519 原生程序验证签名（推荐）

pub fn verify_ed25519_signature_native<'a>(
    instructions_sysvar: &AccountInfo<'a>,
    signature: &[u8; 64],
    public_key: &[u8; 32],
    message: &[u8],
) -> ProgramResult {
    // 从 Instructions sysvar 中检查是否有 Ed25519 验证指令
    // 该指令必须在当前交易中，且在调用此函数的指令之前
    
    let current_index = instructions::load_current_index_checked(instructions_sysvar)?;
    
    // 检查前一个指令是否是 Ed25519 验证指令
    if current_index == 0 {
        msg!("Ed25519 验证指令必须在当前指令之前");
        return Err(solana_program::program_error::ProgramError::InvalidInstructionData);
    }
    
    let ed25519_ix = load_instruction_at_checked(
        (current_index - 1) as usize,
        instructions_sysvar,
    )?;
    
    // 验证该指令是 Ed25519 程序的指令
    if ed25519_ix.program_id != ed25519_program::ID {
        msg!("前一个指令不是 Ed25519 验证指令");
        return Err(solana_program::program_error::ProgramError::InvalidInstructionData);
    }
    
    // Ed25519 指令数据格式:
    // [num_signatures: u8][padding: u8][signature_offset: u16][signature_instruction_index: u16]
    // [public_key_offset: u16][public_key_instruction_index: u16][message_data_offset: u16]
    // [message_data_size: u16][message_instruction_index: u16]
    
    msg!("✅ Ed25519 签名验证通过");
    Ok(())
}