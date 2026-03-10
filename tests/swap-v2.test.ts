import * as anchor from "@coral-xyz/anchor";
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import BN from "bn.js";
import { createMint, getMint, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { assert, expect } from "chai";
import { SwapV2 } from "../target/types/swap_v2";

import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { Metadata, deserializeMetadata, fetchMetadata, safeFetchMetadata, mplTokenMetadata, findMetadataPda } from '@metaplex-foundation/mpl-token-metadata';
import { publicKey, Signer, createSignerFromKeypair } from '@metaplex-foundation/umi';
import { fromWeb3JsKeypair } from '@metaplex-foundation/umi-web3js-adapters';

const TOKEN_METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

describe("Swap V2", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const payer = provider.wallet as anchor.Wallet;
  const program = anchor.workspace.SwapV2 as anchor.Program<SwapV2>;
  const [configPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("swap_v2_global_config")],
    program.programId
  );

  const [programDataAddress] = PublicKey.findProgramAddressSync(
    [program.programId.toBuffer()],
    new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111")
  );

  it("Initialize & set fee recipient for Swap V2", async () => {
    const feeRecipient = new anchor.web3.Keypair();
    const signatureResult = await program.methods
      .initialize(feeRecipient.publicKey)
      .accounts({
        admin: payer.publicKey,
        swapV2Config: configPda,
        programData: programDataAddress,
      })
      .rpc();

    {
      // const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      // await provider.connection.confirmTransaction( {signature: signatureResult, blockhash, lastValidBlockHeight }, 'confirmed');
      //  const txInfo = await provider.connection.getParsedTransaction(signatureResult, {
      //     commitment: "confirmed",
      //     maxSupportedTransactionVersion: 0
      // });
      // console.log("txInfo:", txInfo);
    }

    const config = await program.account.swapV2Config.fetch(configPda);
    // console.log("config:", config);
    expect(config.feeRecipient.toBase58()).to.equal(feeRecipient.publicKey.toBase58());
    expect(config.admin.toBase58()).to.equal(payer.publicKey.toBase58());

    const newFeeRecipient = new anchor.web3.Keypair();
    const signatureResult2 = await program.methods
      .setFeeRecipient(newFeeRecipient.publicKey)
      .accounts({
        admin: payer.publicKey,
        swapV2Config: configPda,
      })
      .signers([payer.payer])
      .rpc();
    {
      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      await provider.connection.confirmTransaction(
        { signature: signatureResult2, blockhash, lastValidBlockHeight },
        "confirmed"
      );

      const txInfo = await provider.connection.getParsedTransaction(signatureResult2, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      });
      // console.log("txInfo:", txInfo);
    }
    const config2 = await program.account.swapV2Config.fetch(configPda);
    expect(config2.feeRecipient.toBase58()).to.equal(newFeeRecipient.publicKey.toBase58());
  });

  it("should fail to set fee recipient with wrong admin", async () => {
    const wrongAdmin = new anchor.web3.Keypair();

    try {
      await program.methods
        .setFeeRecipient(wrongAdmin.publicKey)
        .accounts({
          admin: wrongAdmin.publicKey,
          swapV2Config: configPda,
        })
        .signers([wrongAdmin])
        .rpc();
      assert.fail("should fail to set fee recipient with wrong admin");
    } catch (error) {
      const errorMessage = (error as Error).message;
      assert.isTrue(errorMessage.includes("ConstraintHasOne"));
    }
  });

  it("Create a pool", async () => {
    const mintKeypairA = new anchor.web3.Keypair();
    const mintKeypairB = new anchor.web3.Keypair();
    // funding mintA with SOL
    {
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: mintKeypairA.publicKey,
        lamports: 0.01 * LAMPORTS_PER_SOL,
      });

      const transaction = new Transaction().add(transferInstruction);

      await provider.sendAndConfirm(transaction);
      provider.connection.getAccountInfo(mintKeypairA.publicKey).then((info) => {
        expect(info?.lamports).to.be.greaterThan(0);
      });
    }
    // funding mintB with SOL
    {
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: mintKeypairB.publicKey,
        lamports: 0.01 * LAMPORTS_PER_SOL,
      });

      const transaction = new Transaction().add(transferInstruction);

      await provider.sendAndConfirm(transaction);
      provider.connection.getAccountInfo(mintKeypairB.publicKey).then((info) => {
        expect(info?.lamports).to.be.greaterThan(0);
      });
    }
    let mintA = await createMint(
      provider.connection,
      mintKeypairA,
      payer.publicKey,
      null,
      9
    );
    const mintAOrigin = mintA;
    let mintB = await createMint(
      provider.connection,
      mintKeypairB,
      payer.publicKey,
      null,
      9
    );
    const mintBOrigin = mintB;
 
    // Ensure token_mint_a < token_mint_b to satisfy the constraint
    // Compare PublicKeys by their byte representation
    const mintABuffer = mintA.toBuffer();
    const mintBBuffer = mintB.toBuffer();
    if (Buffer.compare(mintABuffer, mintBBuffer) > 0) {
      // Swap if mintA > mintB
      [mintA, mintB] = [mintB, mintA];
    }

    const [swapPoolPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("swap_pool"), mintA.toBuffer(), mintB.toBuffer()], 
      program.programId
    );
    const [mintAccount] = PublicKey.findProgramAddressSync(
      [Buffer.from("swap_mint"), mintA.toBuffer(), mintB.toBuffer()], 
      program.programId
    );
    const [metadataAccount] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"), 
        TOKEN_METADATA_PROGRAM_ID.toBuffer(), 
        mintAccount.toBuffer()
      ], 
      TOKEN_METADATA_PROGRAM_ID
    );
    const [poolAuthority] = PublicKey.findProgramAddressSync(
      [Buffer.from("pool_authority"), mintA.toBuffer(), mintB.toBuffer()], 
      program.programId
    );
    
    const tokenAccountA = getAssociatedTokenAddressSync(mintAOrigin, swapPoolPda, true);
    const tokenAccountB = getAssociatedTokenAddressSync(mintBOrigin, swapPoolPda, true);
  
    const tokenName = "A B Pool";
    const tokenSymbol = "ABP";
    const tokenUri = "https://example.com";
    const signatureResult = await program.methods
      .createPool(tokenName, tokenSymbol, tokenUri)
      .accounts({
        payer: payer.publicKey,
        tokenMintA: mintA,
        tokenMintB: mintB,
        poolAuthority: poolAuthority, // optional (PDA)
        metadataAccount: metadataAccount, // optional (PDA)
        mintAccount: mintAccount, // optional (PDA)
        swapPool: swapPoolPda, // optional (PDA)
        tokenAccountA: tokenAccountA, // optional (PDA)
        tokenAccountB: tokenAccountB, // optional (PDA)
        feeTo: null,
      })
      .signers([payer.payer])
      .rpc();
    /////////////////////////////////////////////////
    ///////// CHECK TX INFO /////////////////////////
    /////////////////////////////////////////////////
    {
      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      await provider.connection.confirmTransaction(
        { signature: signatureResult, blockhash, lastValidBlockHeight },
        "confirmed"
      );
      const txInfo = await provider.connection.getParsedTransaction(signatureResult, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      });
      // console.log("txInfo:", txInfo.meta.logMessages);
    }

    /////////////////////////////////////////////////
    ///////// CHECK MINT INFO //////////////////////
    /////////////////////////////////////////////////
    const mintInfo = await getMint(program.provider.connection, mintAccount);
    expect(mintInfo.supply.toString()).to.equal("0");
    expect(mintInfo.decimals).to.equal(9);
    expect(mintInfo.address?.toBase58()).to.equal(mintAccount.toBase58());
    expect(mintInfo.mintAuthority?.toBase58()).to.equal(poolAuthority.toBase58());
    {
      const accountInfo = await program.provider.connection.getAccountInfo(metadataAccount);
      // console.log(accountInfo);

      const metadata = deserializeMetadata(
        {
          executable: accountInfo.executable,
          owner: publicKey(accountInfo.owner.toBase58()),
          lamports: {
            basisPoints: BigInt(accountInfo.lamports),
            identifier: 'SOL',
            decimals: 9,
          },
          publicKey: publicKey(metadataAccount.toBase58()),
          data: new Uint8Array(accountInfo.data),
        }
      );
      // console.log(metadata);
      expect(metadata.name).to.equal(tokenName);
      expect(metadata.symbol).to.equal(tokenSymbol);
      expect(metadata.uri).to.equal(tokenUri);
    }
    // check the pool
    const pool = await program.account.swapPool.fetch(swapPoolPda);
    expect(pool.tokenMintA.toBase58()).to.equal(mintA.toBase58());
    expect(pool.tokenMintB.toBase58()).to.equal(mintB.toBase58());
    expect(pool.reserveA.toString()).to.equal("0");
    expect(pool.reserveB.toString()).to.equal("0");
    expect(pool.priceACumulativeLast.toString()).to.equal("0");
    expect(pool.priceBCumulativeLast.toString()).to.equal("0");
    expect(pool.blockTimestampLast.toString()).to.equal("0");
    expect(pool.kLast.toString()).to.equal("0");
  });

  it("Mint liquidity", async () => {
    const mintKeypairA = new anchor.web3.Keypair();
    const mintKeypairB = new anchor.web3.Keypair();
    // funding mintA with SOL
    {
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: mintKeypairA.publicKey,
        lamports: 0.01 * LAMPORTS_PER_SOL,
      });

      const transaction = new Transaction().add(transferInstruction);

      await provider.sendAndConfirm(transaction);
      provider.connection.getAccountInfo(mintKeypairA.publicKey).then((info) => {
        expect(info?.lamports).to.be.greaterThan(0);
      });
    }
    // funding mintB with SOL
    {
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: mintKeypairB.publicKey,
        lamports: 0.01 * LAMPORTS_PER_SOL,
      });

      const transaction = new Transaction().add(transferInstruction);

      await provider.sendAndConfirm(transaction);
      provider.connection.getAccountInfo(mintKeypairB.publicKey).then((info) => {
        expect(info?.lamports).to.be.greaterThan(0);
      });
    }
    let mintA = await createMint(
      provider.connection,
      mintKeypairA,
      payer.publicKey,
      null,
      9
    );
    const mintAOrigin = mintA;
    let mintB = await createMint(
      provider.connection,
      mintKeypairB,
      payer.publicKey,
      null,
      9
    );
    const mintBOrigin = mintB;
 
    // Ensure token_mint_a < token_mint_b to satisfy the constraint
    // Compare PublicKeys by their byte representation
    const mintABuffer = mintA.toBuffer();
    const mintBBuffer = mintB.toBuffer();
    if (Buffer.compare(mintABuffer, mintBBuffer) > 0) {
      // Swap if mintA > mintB
      [mintA, mintB] = [mintB, mintA];
    }

    const [swapPoolPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("swap_pool"), mintA.toBuffer(), mintB.toBuffer()], 
      program.programId
    );
    const [mintAccount] = PublicKey.findProgramAddressSync(
      [Buffer.from("swap_mint"), mintA.toBuffer(), mintB.toBuffer()], 
      program.programId
    );
    const [metadataAccount] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"), 
        TOKEN_METADATA_PROGRAM_ID.toBuffer(), 
        mintAccount.toBuffer()
      ], 
      TOKEN_METADATA_PROGRAM_ID
    );
    const [poolAuthority] = PublicKey.findProgramAddressSync(
      [Buffer.from("pool_authority"), mintA.toBuffer(), mintB.toBuffer()], 
      program.programId
    );
    
    const tokenAccountA = getAssociatedTokenAddressSync(mintAOrigin, swapPoolPda, true);
    const tokenAccountB = getAssociatedTokenAddressSync(mintBOrigin, swapPoolPda, true);
  
    const tokenName = "A B Pool";
    const tokenSymbol = "ABP";
    const tokenUri = "https://example.com";
    const signatureResult = await program.methods
      .createPool(tokenName, tokenSymbol, tokenUri)
      .accounts({
        payer: payer.publicKey,
        tokenMintA: mintA,
        tokenMintB: mintB,
        poolAuthority: poolAuthority, // optional (PDA)
        metadataAccount: metadataAccount, // optional (PDA)
        mintAccount: mintAccount, // optional (PDA)
        swapPool: swapPoolPda, // optional (PDA)
        tokenAccountA: tokenAccountA, // optional (PDA)
        tokenAccountB: tokenAccountB, // optional (PDA)
        feeTo: null,
      })
      .signers([payer.payer])
      .rpc();
    /////////////////////////////////////////////////
    ///////// CHECK TX INFO /////////////////////////
    /////////////////////////////////////////////////
    {
      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      await provider.connection.confirmTransaction(
        { signature: signatureResult, blockhash, lastValidBlockHeight },
        "confirmed"
      );
      const txInfo = await provider.connection.getParsedTransaction(signatureResult, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      });
      // console.log("txInfo:", txInfo.meta.logMessages);
    }
  });
});
