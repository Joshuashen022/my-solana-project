import * as anchor from '@coral-xyz/anchor';
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import type { CreateToken } from '../target/types/create_token';
import BN from "bn.js";
import { getAssociatedTokenAddressSync, getMint, getAccount } from "@solana/spl-token";
import { assert, expect } from "chai";
// import { Idl , Program} from '@coral-xyz/anchor';
import fs from "fs";

describe('Create Tokens', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const payer = provider.wallet as anchor.Wallet;
  const program = anchor.workspace.CreateToken as anchor.Program<CreateToken>;
  const TOKEN_METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

  const metadata = {
    name: 'Solana Gold',
    symbol: 'GOLDSOL',
    uri: 'https://raw.githubusercontent.com/solana-developers/program-examples/new-examples/tokens/tokens/.assets/spl-token.json',
  };

  const decimals = 9;
  // Generate new keypair to use as address for mint account.
  // mint account store the token metadata
  const erc20MintKeypair = new Keypair();

  // Generate new keypair to use as address for mintTo wallet.
  const mintToKeypair = new Keypair();

  const [metadataAddress] = anchor.web3.PublicKey.findProgramAddressSync(
    [
      Buffer.from("metadata"),
      TOKEN_METADATA_PROGRAM_ID.toBuffer(),
      erc20MintKeypair.publicKey.toBuffer(),
    ],
    TOKEN_METADATA_PROGRAM_ID
  );

  it('Create an SPL Token!', async () => {

    // SPL Token default = 9 decimals
    await program.methods
      .createToken(decimals, metadata.name, metadata.symbol, metadata.uri)
      .accounts({
        payer: payer.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
        metadataAccount: metadataAddress, // optional (PDA)
      })
      .signers([erc20MintKeypair])
      .rpc();

    const mintInfo = await getMint(program.provider.connection, erc20MintKeypair.publicKey);
    expect(mintInfo.supply.toString()).to.equal('0');
    expect(mintInfo.decimals).to.equal(decimals);
    // token address
    expect(mintInfo.address.toBase58()).to.equal(erc20MintKeypair.publicKey.toBase58());
    // token owner
    expect(mintInfo.mintAuthority?.toBase58()).to.equal(payer.publicKey.toBase58());
    
  });

  it('Create an NFT!', async () => {
    // Generate new keypair to use as address for mint account.
    const mintNFTKeypair = new Keypair();
    const [metadataAddressNFT] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mintNFTKeypair.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );
    // NFT default = 0 decimals
    await program.methods
      .createToken(0, metadata.name, metadata.symbol, metadata.uri)
      .accounts({
        payer: payer.publicKey,
        mintAccount: mintNFTKeypair.publicKey,
        metadataAccount: metadataAddressNFT, // optional (PDA)
      })
      .signers([mintNFTKeypair])
      .rpc();

      const mintInfo = await getMint(program.provider.connection, mintNFTKeypair.publicKey);
      expect(mintInfo.supply.toString()).to.equal('0');
      expect(mintInfo.decimals).to.equal(0);
      // token address
      expect(mintInfo.address.toBase58()).to.equal(mintNFTKeypair.publicKey.toBase58());
      // token owner
      expect(mintInfo.mintAuthority?.toBase58()).to.equal(payer.publicKey.toBase58());
      
  });

  it('Mint an ERC20 Token!', async () => {
    // ATA:Derive the associated token address account for the mint and recipient.
    const recepientTokenAddress = getAssociatedTokenAddressSync(
        erc20MintKeypair.publicKey,
        mintToKeypair.publicKey,
    );
    await program.methods
      .mintToken(new BN(1000000000))
      .accounts({
        mintAuthority: payer.publicKey,
        to: mintToKeypair.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
        associatedTokenAccount: recepientTokenAddress, // (optional) because anchor's structure 
      })
      .rpc();

      const accountInfo = await getAccount(program.provider.connection, recepientTokenAddress);
      expect(accountInfo.amount.toString()).to.equal('1000000000');
  });

  it('Burn an ERC20 Token!', async () => {
    // ATA:Derive the associated token address account for the mint and recipient.
    const recepientTokenAddress = getAssociatedTokenAddressSync(
        erc20MintKeypair.publicKey,
        mintToKeypair.publicKey,
    );
    await program.methods
      .burnToken(new BN(500000000))
      .accounts({
        from: mintToKeypair.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
        associatedTokenAccount: recepientTokenAddress, // (optional) because anchor's structure ·
      })
      .signers([mintToKeypair])
      .rpc();

      const accountInfo = await getAccount(program.provider.connection, recepientTokenAddress);
      expect(accountInfo.amount.toString()).to.equal('500000000');
  });

  it('Transfer an ERC20 Token!', async () => {
  // Generate new keypair to use as address for recipient wallet.
    const recipientKeypair2 = new Keypair();
    
    const senderTokenAddress = getAssociatedTokenAddressSync(
      erc20MintKeypair.publicKey,
      mintToKeypair.publicKey,
    );
    const recipientTokenAddress = getAssociatedTokenAddressSync(
      erc20MintKeypair.publicKey,
      recipientKeypair2.publicKey,
    );

    // funding sender wallet with SOL
    {
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: mintToKeypair.publicKey,
        lamports: 0.01 * LAMPORTS_PER_SOL
      });
      
      const transaction = new Transaction().add(transferInstruction);
      
      await provider.sendAndConfirm(
        transaction,
      );
      provider.connection.getAccountInfo(recipientTokenAddress).then(info => {
        expect(info?.lamports).to.be.greaterThan(0);
      });
    }
    // Transfer Checked
    {
      const signatureResult = await program.methods
      .transferTokens(new BN(10), 9)
      .accounts({
        sender: mintToKeypair.publicKey,
        to: recipientKeypair2.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
        senderTokenAccount: senderTokenAddress, // optional (PDA)
        toTokenAccount: recipientTokenAddress, // optional (PDA)
      })
      .signers([mintToKeypair])
      .rpc();

      const accountInfo = await getAccount(program.provider.connection, recipientTokenAddress);
      // console.log(accountInfo);
      expect(accountInfo.amount.toString()).to.equal('10');

      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      await provider.connection.confirmTransaction( {signature: signatureResult, blockhash, lastValidBlockHeight }, 'confirmed');
  
      const txInfo = await provider.connection.getParsedTransaction(signatureResult, {
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0
      });
      // console.log("txInfo:", txInfo.meta.logMessages);
      assert.exists(signatureResult, "Transaction should succeed");
      assert.exists(txInfo.meta.logMessages.includes("Transferring tokens with decimals..."));
    }

    // Transfer
    {
      const signatureResult = await program.methods
      .transferTokens(new BN(10), null)
      .accounts({
        sender: mintToKeypair.publicKey,
        to: recipientKeypair2.publicKey,
        mintAccount: erc20MintKeypair.publicKey,
        senderTokenAccount: senderTokenAddress, // optional (PDA)
        toTokenAccount: recipientTokenAddress, // optional (PDA)
      })
      .signers([mintToKeypair])
      .rpc();

      const accountInfo = await getAccount(program.provider.connection, recipientTokenAddress);
      // console.log(accountInfo);
      expect(accountInfo.amount.toString()).to.equal('20');

      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      await provider.connection.confirmTransaction( {signature: signatureResult, blockhash, lastValidBlockHeight }, 'confirmed');
  
      const txInfo = await provider.connection.getParsedTransaction(signatureResult, {
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0
      });
      // console.log("txInfo:", txInfo.meta.logMessages);
      assert.exists(signatureResult, "Transaction should succeed");
      assert.exists(txInfo.meta.logMessages.includes("Transferring tokens without decimals..."));
    }
  });
});

