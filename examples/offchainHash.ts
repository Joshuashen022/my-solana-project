import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { MyProject } from "../target/types/my_project";

// Method 1: Simulate transaction (free, no on-chain storage)
async function getHashOffChain(program: Program<MyProject>, data: Buffer) {
    const dummyKeypair = anchor.web3.Keypair.generate();

    // Simulate the transaction without actually sending it
    const tx = await program.methods
        .computeHashOnly(data)
        .accounts({
            user: dummyKeypair.publicKey,
        })
        .simulate();

    // Parse the hash from logs
    // The program will emit: "Hash: [32 bytes]"
    const logs = tx.events || [];
    console.log("Simulated - Hash computed off-chain:", logs);

    return logs;
}

// Method 2: Fetch stored hash from account (if previously stored)
// async function getStoredHash(
//     program: Program<MyProject>,
//     hashAccountAddress: anchor.web3.PublicKey
// ) {
//     const hashAccount = await program.account.hashAccount.fetch(hashAccountAddress);
//
//     console.log("Stored hash:", hashAccount.hash);
//     console.log("Data length:", hashAccount.dataLength.toString());
//     console.log("Timestamp:", new Date(hashAccount.timestamp.toNumber() * 1000));
//
//     return hashAccount.hash;
// }

// Method 3: Compute hash client-side (fastest, completely free)
// async function getHashClientSide(data: Buffer) {
//     // Import blake3 npm package for client-side hashing
//     const { hash } = await import('blake3');
//
//     const hasher = hash(data);
//     console.log("Client-side hash:", hasher.toString('hex'));
//
//     return hasher;
// }

// Example usage
async function example() {
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);

    const program = anchor.workspace.Blake3HashProgram as Program<MyProject>;
    const data = Buffer.from("Hello, Solana!");

    // Option 1: Simulate (free, uses program logic)
    console.log("=== Simulated Transaction ===");
    await getHashOffChain(program, data);

    // Option 2: Fetch from stored account (requires prior storage)
    // const hashAccountPDA = ...; // Your PDA address
    // await getStoredHash(program, hashAccountPDA);

    // // Option 3: Client-side (fastest, no RPC call)
    // console.log("\n=== Client-Side Computation ===");
    // await getHashClientSide(data);
}

example();