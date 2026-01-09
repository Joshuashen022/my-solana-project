import * as anchor from '@coral-xyz/anchor';
import { Keypair } from '@solana/web3.js';
import type { CreateToken } from '../target/types/create_token';
import BN from "bn.js";
import { getAssociatedTokenAddressSync, getMint, getAccount } from "@solana/spl-token";
import { assert, expect } from "chai";

describe('Create Tokens', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const payer = provider.wallet as anchor.Wallet;
  const program = anchor.workspace.CreateToken as anchor.Program<CreateToken>;

  const metadata = {
    name: 'Solana Gold',
    symbol: 'GOLDSOL',
    uri: 'https://raw.githubusercontent.com/solana-developers/program-examples/new-examples/tokens/tokens/.assets/spl-token.json',
  };
  // Generate new keypair to use as address for mint account.
  const erc20MintKeypair = new Keypair();

  // Generate new keypair to use as address for recipient wallet.
  const recipientKeypair = new Keypair();

  it('Create an SPL Token!', async () => {

    // SPL Token default = 9 decimals
    await program.methods
      .createToken(9, metadata.name, metadata.symbol, metadata.uri)
      .accounts({
        payer: payer.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
      })
      .signers([erc20MintKeypair])
      .rpc();

    const mintInfo = await getMint(program.provider.connection, erc20MintKeypair.publicKey);
    expect(mintInfo.supply.toString()).to.equal('0');
    expect(mintInfo.decimals).to.equal(9);
    // token address
    expect(mintInfo.address.toBase58()).to.equal(erc20MintKeypair.publicKey.toBase58());
    // token owner
    expect(mintInfo.mintAuthority?.toBase58()).to.equal(payer.publicKey.toBase58());
    
  });

  it('Create an NFT!', async () => {
    // Generate new keypair to use as address for mint account.
    const mintKeypair = new Keypair();

    // NFT default = 0 decimals
    await program.methods
      .createToken(0, metadata.name, metadata.symbol, metadata.uri)
      .accounts({
        payer: payer.publicKey,
        mintAccount: mintKeypair.publicKey,
      })
      .signers([mintKeypair])
      .rpc();

      const mintInfo = await getMint(program.provider.connection, mintKeypair.publicKey);
      expect(mintInfo.supply.toString()).to.equal('0');
      expect(mintInfo.decimals).to.equal(0);
      // token address
      expect(mintInfo.address.toBase58()).to.equal(mintKeypair.publicKey.toBase58());
      // token owner
      expect(mintInfo.mintAuthority?.toBase58()).to.equal(payer.publicKey.toBase58());
      
  });

  it('Mint an ERC20 Token!', async () => {
    await program.methods
      .mintToken(new BN(1000000000))
      .accounts({
        mintAuthority: payer.publicKey,
        recipient: recipientKeypair.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
      })
      .rpc();
      // ATA:Derive the associated token address account for the mint and recipient.
      const recepientTokenAddress = getAssociatedTokenAddressSync(
        erc20MintKeypair.publicKey,
        recipientKeypair.publicKey,
      );
      const accountInfo = await getAccount(program.provider.connection, recepientTokenAddress);
      expect(accountInfo.amount.toString()).to.equal('1000000000');
  });

  it('Burn an ERC20 Token!', async () => {
    await program.methods
      .burnToken(new BN(500000000))
      .accounts({
        user: recipientKeypair.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
      })
      .signers([recipientKeypair])
      .rpc();
      // ATA:Derive the associated token address account for the mint and recipient.
      const recepientTokenAddress = getAssociatedTokenAddressSync(
        erc20MintKeypair.publicKey,
        recipientKeypair.publicKey,
      );
      const accountInfo = await getAccount(program.provider.connection, recepientTokenAddress);
      expect(accountInfo.amount.toString()).to.equal('500000000');
  });
});