import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorError } from "@coral-xyz/anchor";
import { MyProject } from "../target/types/my_project";
import { Keypair, PublicKey } from "@solana/web3.js";
import { assert, expect } from "chai";
import BN from "bn.js";

describe("my-project", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program2 = anchor.workspace.MyProject as Program<MyProject>;
  const provider = anchor.getProvider();
  const newAccountKp = Keypair.generate();
  const origin = 42;

  it("initialized should work", async () => {
    // Add your test here.
    // const newAccountKp = new
    const data = new BN(origin);
    const signature = await program2
        .methods
        .initialize(data)
        .accounts({
            newAccount: newAccountKp.publicKey, // 指定地址，这个地址还不存在！
            // signer: anchor.getProvider().publicKey, // optional
        })
        .signers([newAccountKp])// 需要新账户的签名授权创建
        .rpc();// ← 这里钱包会自动签名交易
        const currentData = await program2.account.newAccount.fetch(newAccountKp.publicKey);

      expect(Number(currentData.data)).to.equals(origin);
  });

  it("Is increase!", async () => {
      await program2
          .methods
          .increment()
          .accounts({
                newAccount: newAccountKp.publicKey, // 这个地址已经存在！
                signer: anchor.getProvider().publicKey,
            })
          // 不需要 .signers([newAccountKp])
            .rpc();
        const currentData2 = await program2.account.newAccount.fetch(newAccountKp.publicKey);
        expect(Number(currentData2.data)).to.equals(origin + 1);
    });

  it("re-initialized should work", async () => {
        // Add your test here.
        // const newAccountKp = new
        const data = new BN(origin);
        await program2
            .methods
            .initialize(data)
            .accounts({
                newAccount: newAccountKp.publicKey,
                // signer: anchor.getProvider().publicKey, // optional
            })
            .signers([newAccountKp])
            .rpc();
        const currentData = await program2.account.newAccount.fetch(newAccountKp.publicKey);

        expect(Number(currentData.data)).to.equals(origin);
    });

    it("re-initialized different owner should filed", async () => {
        // Add your test here.
        // const newAccountKp = new
        const random = Keypair.generate();
        const data = new BN(origin);
        try {
            await program2
                .methods
                .initialize(data)
                .accounts({
                    newAccount: newAccountKp.publicKey,
                })
                .signers([random])// should be same as `newAccountKp`
                .rpc();
        }catch (error) {
            const errorMessage = (error as Error).message;
            assert.isTrue(errorMessage.includes('unknown signer'));
        }

    });

  it("create_address_info should work", async () => {
    // Add your test here.
    // Use much shorter strings to reduce compute unit consumption
    const name = "John";
    const houseNumber = 123;
    const street = "Main";
    const city = "NY";
    const newAccountKp = Keypair.generate();
    const tx = await program2
        .methods
        .createAddressInfo(name, houseNumber, street, city)
        .accounts({
          addressInfo: newAccountKp.publicKey,
          payer: anchor.getProvider().publicKey,
        })
        .signers([newAccountKp])
        .rpc();
    // console.log("Your transaction signature", tx);
  });

  it("check_account should work", async () => {
        // Add your test here.
        // Use much shorter strings to reduce compute unit consumption
        const name = "John";
        const houseNumber = 123;
        const street = "Main";
        const city = "NY";
        const newAccountKp = Keypair.generate();

        await program2
            .methods
            .checkAddressInfo(name, houseNumber, street, city)
            .accounts({
                addressInfo: newAccountKp.publicKey,
                payer: anchor.getProvider().publicKey,
            })
            .signers([newAccountKp])
            .rpc();

        try {
            const keypair = Keypair.generate();

            await program2
                .methods
                .checkAddressInfo("ss", 0, street, city)
                .accounts({
                    addressInfo: keypair.publicKey,
                    payer: anchor.getProvider().publicKey,
                })
                .signers([keypair])
                .rpc();

        } catch (e) {
            assert.isTrue(e instanceof AnchorError);
        }
    });

  it("create & close user should work", async () => {
      // Add your test here.
      // Use much shorter strings to reduce compute unit consumption
      const name = "John";
      const houseNumber = 123;
      const street = "Main";
      const city = "NY";
      const newAccountKp = Keypair.generate();

      // Airdrop SOL to the new account to pay for account creation
      const user = (provider.wallet as anchor.Wallet).payer;
      const signature = await provider.connection.requestAirdrop(newAccountKp.publicKey, 2 * anchor.web3.LAMPORTS_PER_SOL);

      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      // Wait for the airdrop to be confirmed
      await provider.connection.confirmTransaction( {signature, blockhash, lastValidBlockHeight }, 'confirmed');

      // Derive the PDA for the user's account.
      const [userAccountAddress] = PublicKey
          .findProgramAddressSync(
              [Buffer.from('USER'), user.publicKey.toBuffer()],
              program2.programId
          );
      
      const signature2 = await program2
            .methods
            .createUser(name)
            // .accounts({
            //     user: user.publicKey,// 这个不再需要，因为user是provider的
            // })
            .signers([user])
            .rpc();
      {
          const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
          await provider.connection.confirmTransaction( {signature: signature2, blockhash, lastValidBlockHeight }, 'confirmed');
          const txInfo = await provider.connection.getParsedTransaction(signature2, {
              commitment: "confirmed",
              maxSupportedTransactionVersion: 0
          });
          // console.log("logs", txInfo.meta.logMessages)
          expect(txInfo.meta.logMessages).to.contain("Program log: Create new user")
      }
      const dataFromPda = await program2.account.userState.fetch(userAccountAddress);
      expect(dataFromPda.name).equals(name)
    });

});
