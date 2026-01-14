import * as anchor from "@coral-xyz/anchor";
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import BN from "bn.js";
import { getAssociatedTokenAddressSync, getMint, getAccount } from "@solana/spl-token";
import { assert, expect } from "chai";
import { SwapV2 } from "../target/types/swap_v2";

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
      console.log("txInfo:", txInfo);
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
});
