use anchor_lang::prelude::*;

#[error_code]
pub enum MyError {
    #[msg("zero value")]
    ZeroValue,
    #[msg("zero value1")]
    ZeroValue1,
    #[msg("zero value2")]
    ZeroValue2,
}


pub fn error_handle_inner(_street: String, _name: String, _house_number: u8) -> Result<()> {
    if &_street == "" {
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
    return Ok(());
}

