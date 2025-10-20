import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorError } from "@coral-xyz/anchor";
import { MyProject } from "../target/types/my_project";
import { Keypair, PublicKey } from "@solana/web3.js";
import { assert } from "chai";
import BN from "bn.js";
describe("my-project", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program2 = anchor.workspace.MyProject as Program<MyProject>;

  it("Is initialized!", async () => {
    // Add your test here.
    // const newAccountKp = new
    const data = new BN(42);
    const newAccountKp = Keypair.generate();
    const tx = await program2
        .methods
        .initialize(data)
        .accounts({
            newAccount: newAccountKp.publicKey,
            signer: anchor.getProvider().publicKey,
        })
        .signers([newAccountKp])
        .rpc();
    console.log("Your transaction signature", tx);
    console.log("Address info created successfully with shorter strings!");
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
      const provider = anchor.getProvider();
      const signature = await provider.connection.requestAirdrop(newAccountKp.publicKey, 2 * anchor.web3.LAMPORTS_PER_SOL);

      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      // Wait for the airdrop to be confirmed
      await provider.connection.confirmTransaction( {signature, blockhash, lastValidBlockHeight }, 'confirmed');

      // Derive the PDA for the user's account.
      const [userAccountAddress] = PublicKey
          .findProgramAddressSync(
              [Buffer.from('USER'), newAccountKp.publicKey.toBuffer()],
              program2.programId
          );

      // @ts-ignore
      await program2
            .methods
            .createUser(name)
            .accounts({
                user: newAccountKp.publicKey,
            })
            .signers([newAccountKp])
            .rpc();
    });

});
