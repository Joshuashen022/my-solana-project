import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorError } from "@coral-xyz/anchor";
import { MyProject } from "../target/types/my_project";
import { Lever } from '../target/types/lever';
import { Keypair,LAMPORTS_PER_SOL, PublicKey, Ed25519Program, Transaction } from "@solana/web3.js";
import { assert, expect } from "chai";
import BN from "bn.js";

describe("my-project", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const lever = anchor.workspace.Lever as Program<Lever>;
  const program = anchor.workspace.MyProject as Program<MyProject>;
  const provider = anchor.getProvider();
  const newAccountKp = Keypair.generate();
  const origin = 42;

  it("initialized should work", async () => {
    
    const accountInfoBeforeCreate = await program.provider.connection.getAccountInfo(newAccountKp.publicKey);
    expect(accountInfoBeforeCreate).to.be.null;

    // Add your test here.
    // const newAccountKp = new
    const data = new BN(origin);
    await program.methods
        .initialize(data)
        .accounts({
            newAccount: newAccountKp.publicKey, // 指定地址，这个地址还不存在！
            // signer: anchor.getProvider().publicKey, // optional
        })
        // additional proof, we have the right to update the data for `newAccountKp.publicKey`
        // proof we have the right to update the data for `newAccountKp.publicKey`
        .signers([newAccountKp])
        .rpc();// ← 这里钱包会自动签名交易
    
    const accountInfo = await program.provider.connection.getAccountInfo(newAccountKp.publicKey);
    expect(accountInfo).to.not.be.null;
    // console.log("✓ accountInfo:", JSON.stringify(accountInfo, null, 2));
    // ✓ accountInfo: {
    //     "data": {
    //       "type": "Buffer",
    //       "data": [
    //          176,95,4,118,91,177,125,232, // first 8 of Sha256 hash of account:NewAccount
    //          42,0,0,0,0,0,0,0,] //uint 64 in Little-Endian
    //     },
    //     "executable": false,
    //     "lamports": 1002240,
    //     "owner": "GhT9px93wzhk8TB9rjP5jMntfzvBrrbaNyUByDcM9SHR",
    //     "rentEpoch": 18446744073709552000,
    //     "space": 16
    //   }
    expect(Number(accountInfo.data[8])).to.equals(origin);
    const accountData = await program.account.newAccount.fetch(newAccountKp.publicKey);
    expect(Number(accountData.data)).to.equals(origin);

    {
        await program.methods
        .increment()
        .accounts({
              newAccount: newAccountKp.publicKey, // 这个地址已经存在！
              signer: anchor.getProvider().publicKey,
          })
        // 不需要 .signers([newAccountKp])
          .rpc();
      const currentData2 = await program.account.newAccount.fetch(newAccountKp.publicKey);
      expect(Number(currentData2.data)).to.equals(origin + 1);
    }

    {
        // Add your test here.
        // const newAccountKp = new
        const data = new BN(origin);
        await program
            .methods
            .initialize(data)
            .accounts({
                newAccount: newAccountKp.publicKey,
                // signer: anchor.getProvider().publicKey, // optional
            })
            .signers([newAccountKp])
            .rpc();
        const currentData = await program.account.newAccount.fetch(newAccountKp.publicKey);

        expect(Number(currentData.data)).to.equals(origin);
    }

    {
        // Add your test here.
        // const newAccountKp = new
        const random = Keypair.generate();
        const data = new BN(origin);
        try {
            await program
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
    await program
        .methods
        .createAddressInfo(name, houseNumber, street, city)
        .accounts({
          addressInfo: newAccountKp.publicKey,
          payer: anchor.getProvider().publicKey,
        })
        .signers([newAccountKp])// proof we have the right to update the data for `newAccountKp.publicKey`
        .rpc();
    const accountData = await program.account.maxLengthData.fetch(newAccountKp.publicKey);
    expect(accountData.name).equals(name);
    expect(accountData.houseNumber).equals(houseNumber);
    expect(accountData.street).equals(street);
    expect(accountData.city).equals(city);  
    const dataLength = await provider.connection.getAccountInfo(newAccountKp.publicKey).then(info => info.data.length);
    const expectedDataLength = 8 // discriminator
        + 4 + 10 // name String(10)
        + 1 // houseNumber u8
        + 4 + 10 // street String(10)
        + 4 + 10 // city String(10)
    expect(dataLength).equals(expectedDataLength);
    
    const name2 = "John22222222222";
    const houseNumber2 = 100;
    const street2 = "Main222222222";
    const city2 = "NY222222222";
    await program
        .methods
        .updateAddressInfo(name2, houseNumber2, street2, city2)
        .accounts({
          addressInfo: newAccountKp.publicKey,
          payer: anchor.getProvider().publicKey,
        })
        .rpc();
    const dataLength2 = await provider.connection.getAccountInfo(newAccountKp.publicKey).then(info => info.data.length);
    const expectedDataLength2 = 8 // discriminator
        + 4 + name2.length // name String(name2.length)
        + 1 // houseNumber u8
        + 4 + street2.length // street String(street2.length)
        + 4 + city2.length // city String(city2.length)
    expect(dataLength2).equals(expectedDataLength2);
  });

  it("error_handle should work", async () => {
        // Add your test here.
        // Use much shorter strings to reduce compute unit consumption
        const name = "John";
        const houseNumber = 123;
        const street = "Main";
        const city = "NY";
        const newAccountKp = Keypair.generate();

        await program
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

            await program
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

  it("create & close pda_account should work", async () => {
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
      // see it as create2, we can calculate the pda before creating it
      const [userAccountAddress] = PublicKey
          .findProgramAddressSync(
              [Buffer.from('USER'), user.publicKey.toBuffer()],
              program.programId
          );
      
      const signature2 = await program
            .methods
            .createUser(name)
            .accounts({
                user: user.publicKey,// optional, this is not needed, because user is provider's
                userAccount: userAccountAddress, //optional
            })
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
      const dataFromPda = await program.account.userState.fetch(userAccountAddress);
      expect(dataFromPda.name).equals(name)
  });

  it('Initialize the lever', async () => {
    const powerAccount = new anchor.web3.Keypair();

    await lever.methods
        .initialize()
        .accounts({
            power: powerAccount.publicKey,
            user: provider.wallet.publicKey,
        })
        .signers([powerAccount])
        .rpc();
    
    console.log("powerStatus in program before pull lever", 
        await program.account.powerStatus.fetch(powerAccount.publicKey)   
    );
    expect(await program.account.powerStatus.fetch(powerAccount.publicKey).then(data => data.isOn)).to.equal(false);

    await program.methods
        .pullLever('Chris')
        .accounts({
            power: powerAccount.publicKey
        })
        .rpc();

    console.log("powerStatus in program after pull lever", 
        // same as program.account.powerStatus.fetch(powerAccount.publicKey)
        await lever.account.powerStatus.fetch(powerAccount.publicKey)
    );
    expect(await lever.account.powerStatus.fetch(powerAccount.publicKey).then(data => data.isOn)).to.equal(true);
  });

  it("compute_hash_only should work", async () => {
      // 动态导入 ES 模块
      const { computeBlake3Hash } = await import("./helpers/hash.mjs");
        // Add your test here.
        // Use much shorter strings to reduce compute unit consumption
        const testString = "Hello, Solana BLAKE3!";
        const clientHash = computeBlake3Hash(Buffer.from(testString));
        // console.log("Client hash:", clientHash);

        const data = Buffer.from(testString);
        const simulation = await program
            .methods
            .computeHashOnly(data)
            .accounts({})
            .simulate();
        
        // 从 simulation 的 logs 中提取 hash
        // simulation 对象的结构可能是 { value: { logs: [...] } } 或直接 { logs: [...] }
        const simResponse = simulation as any;
        const logs = simResponse.raw || [];
        // 匹配格式: "Program log: [164, 33, 213, 22, ...]" (包含多个数字的数组)
        const hashLog = logs.find((log: string) => 
            log.startsWith("Program log: [") && log.match(/\[\d+,\s*\d+/)
        );
        
        assert.exists(hashLog, "Hash should be logged");
        // console.log("Hash log:", hashLog);
        
        // 从日志中提取数组部分: "Program log: [164, 33, 213, 22, ...]"
        const arrayMatch = hashLog.match(/\[([\d,\s]+)\]/);
        assert.exists(arrayMatch, "Hash array should be found in log");
        
        // 解析数组字符串为数字数组
        const hashArray = arrayMatch[1].split(',').map((num: string) => parseInt(num.trim(), 10));
        const programHash = Buffer.from(hashArray);
        
        // 将客户端 hash (Uint8Array) 转换为 Buffer 以便比较
        const clientHashBuffer = Buffer.from(clientHash);
        
        // 比较两个 hash 是否完全一致
        assert.equal(
            programHash.length,
            clientHashBuffer.length,
            "Hash lengths should match"
        );
        
        assert.equal(
            programHash.toString("hex"),
            clientHashBuffer.toString("hex"),
            "Program hash should match client-side computation"
        );
        
        // console.log("✓ Hashes match! Verification successful.");
        // console.log("Program hash (hex):", programHash.toString("hex"));
        // console.log("Client hash (hex):", clientHashBuffer.toString("hex"));
  });

  it("rent_payer should work", async () => {
    const fundAmount = new BN(LAMPORTS_PER_SOL);

    const [rentVaultPDA] = PublicKey.findProgramAddressSync(
        [Buffer.from('rent_vault')],
        program.programId
    );    	
    // test 1
    {
        // 1 SOL
        await program.methods
            .initRentVault(fundAmount)
            .accounts({
                payer: anchor.getProvider().publicKey,
            })
            .rpc();

        // Check rent vault balance
        const accountInfo =
            await program.provider.connection.getAccountInfo(rentVaultPDA);
        assert(accountInfo.lamports === fundAmount.toNumber());
        // console.log("✓ Rent vault info:", JSON.stringify(accountInfo, null, 2));
    }
		
    // test 2
    {
        // Generate a new keypair for the new account
        const newAccount = new Keypair();

        await program.methods
            .createNewAccount()
            .accounts({
                newAccount: newAccount.publicKey,
            })
            .signers([newAccount])
            .rpc();

        // Minimum balance for rent exemption for new account
        const lamports = await provider.connection.getMinimumBalanceForRentExemption(0);

        // Check that the account was created
        const accountInfo = await provider.connection.getAccountInfo(newAccount.publicKey);
        assert(accountInfo.lamports === lamports);
        // console.log("✓ New account info:", JSON.stringify(accountInfo, null, 2));
    }
  })

  it("verify_signature should work", async () => {
     // Add your test here.
     // Get the wallet's keypair
     const { getPublicKeyHelper, signHelper } = await import("./helpers/hash.mjs");
     const wallet = provider.wallet as anchor.Wallet;
     const keypair = wallet.payer;
     
     // Extract private seed (first 32 bytes of the secret key)
     const secretKey = keypair.secretKey;
     const privateSeed = secretKey.slice(0, 32);
     
     // Generate public key from private seed
     const publicKey = await getPublicKeyHelper(privateSeed);
     
     // Create message and sign it
     const message = 'Hello, Ed25519!';
     const messageBytes = new TextEncoder().encode(message);
     const signature = await signHelper(messageBytes, privateSeed);
     
     // Create Ed25519 instruction (must be first in the transaction)
     const ed25519Instruction = Ed25519Program.createInstructionWithPublicKey({
         publicKey: publicKey,
         message: messageBytes,
         signature: signature,
     });
     
     // Create transaction with Ed25519 instruction first, then verifySignature
     const transaction = new Transaction();
     transaction.add(ed25519Instruction);

     
     console.log("keypair:", newAccountKp.publicKey.toString());
     console.log("SYSVAR_INSTRUCTIONS_PUBKEY:", anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY.toString());
     console.log("provider.publicKey:", anchor.getProvider().publicKey);
     // Add the program's verifySignature instruction
     const verifySignatureIx = await program.methods
         .verifySignature(new BN(100))
         .accounts({
             instructionsSysvar: anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY,
             newAccount: newAccountKp.publicKey,
             signer: anchor.getProvider().publicKey,
         })
         .instruction();
     
     transaction.add(verifySignatureIx);
     
     // Send and confirm the transaction
     const signatureResult = await program.provider.sendAndConfirm(transaction, [newAccountKp]);

    const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
    await provider.connection.confirmTransaction( {signature: signatureResult, blockhash, lastValidBlockHeight }, 'confirmed');

     const txInfo = await provider.connection.getParsedTransaction(signatureResult, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0
    });
    // console.log("txInfo:", txInfo);
    assert.exists(signatureResult, "Transaction should succeed");
    // console.log("Transaction Signature:", signatureResult);
  });

  // this is test is not working in localnet,
  // upgrade_authority_address is different from real network.
  // todo:: simulate this test in real test net.
  it.skip("initialize_program_data should work", async () => {
    const [configPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("swap_v2"),  anchor.getProvider().publicKey.toBuffer()],
        program.programId
      );
    
      const [programDataAddress] = PublicKey.findProgramAddressSync(
        [program.programId.toBuffer()],
        new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111")
      );
      console.log("Payer Address:",  anchor.getProvider().publicKey.toBase58());
      const signatureResult = await program.methods
        .initializeProgramData( anchor.getProvider().publicKey)
        .accounts({
          admin:  anchor.getProvider().publicKey,
          swapV2Config: configPda,
          programData: programDataAddress,
        })
        .rpc();
  
      const { blockhash, lastValidBlockHeight } = await provider.connection.getLatestBlockhash();
      await provider.connection.confirmTransaction( {signature: signatureResult, blockhash, lastValidBlockHeight }, 'confirmed');
  
       const txInfo = await provider.connection.getParsedTransaction(signatureResult, {
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0
      });
      console.log("txInfo:", txInfo);
  });
});
