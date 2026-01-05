use anchor_lang::prelude::*;
pub const ANCHOR_DISCRIMINATOR_SIZE: usize = 8;

pub fn create_address_info_inner(
    ctx: Context<CreateAddressInfo>,
    name: String,
    house_number: u8,
    street: String,
    city: String,
) -> Result<()> {
    *ctx.accounts.address_info = MaxLengthData {
        name,
        house_number,
        street,
        city,
    };
    Ok(())
}

pub fn update_address_info_inner(
    ctx: Context<UpdateAddressInfo>,
    name: String,
    house_number: u8,
    street: String,
    city: String,
) -> Result<()> {
    ctx.accounts.address_info.name = name;
    ctx.accounts.address_info.house_number = house_number;
    ctx.accounts.address_info.street = street;
    ctx.accounts.address_info.city = city;
    Ok(())
}

// data account from private key
// see more at https://www.anchor-lang.com/docs/references/account-constraints
#[derive(Accounts)]
pub struct CreateAddressInfo<'info> {
    #[account(mut)]
    payer: Signer<'info>,

    #[account(
        init,
        payer = payer,
        space = ANCHOR_DISCRIMINATOR_SIZE + MaxLengthData::INIT_SPACE,
    )]
    address_info: Account<'info, MaxLengthData>,
    system_program: Program<'info, System>,
}

// `PublicKey`(signer) and `MaxLengthData`(type) decide the right address to update
// if they are same from the previous create, we can update the data.
#[derive(Accounts)]
#[instruction(name: String, house_number: u8, street: String, city: String)] 
pub struct UpdateAddressInfo<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        mut,
        // 核心改动：重新计算空间
        // 8字节判别器 + 每个字符串的 4字节长度前缀 + 实际字符串长度 + u8的1字节
        // init_if_needed, we can use this command, how ever it's not safe.
        // so we separate the create and update.
        realloc = 8 + 4 + name.len() + 1 + 4 + street.len() + 4 + city.len(),
        realloc::payer = payer,    // 如果空间增加，额外的租金从 payer 扣除
        realloc::zero = false,     // 设为 false 表示我们不打算将新内存全部抹零，而是直接覆盖
    )]
    pub address_info: Account<'info, MaxLengthData>,
    
    pub system_program: Program<'info, System>,
}


#[account]
#[derive(InitSpace)] // automatically calculate the space required for the struct
pub struct MaxLengthData {
    #[max_len(10)] // set a max length for the string
    pub name: String, // 4 bytes + 10 bytes
    pub house_number: u8, // 1 byte
    #[max_len(10)]
    pub street: String, // 4 bytes + 10 bytes
    #[max_len(10)]
    pub city: String, // 4 bytes + 10 bytes
}