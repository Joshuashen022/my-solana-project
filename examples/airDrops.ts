import { Keypair, Connection, LAMPORTS_PER_SOL } from "@solana/web3.js";
import dotenv from "dotenv";
dotenv.config();

const secretKey = process.env.SOLANA_SECRET_KEY || "";

const devRPC = process.env.SOLANA_DEV_RPC || "";


async function main() {
    const decodedSecretKey = new Uint8Array(Buffer.from(secretKey, 'hex'));
    const keypair = Keypair.fromSecretKey(decodedSecretKey);
    console.log(`Public Key: ${keypair.publicKey}`);

    const connection = new Connection(devRPC, "confirmed");

    // Funding an address with SOL automatically creates an account
    const signature = await connection.requestAirdrop(
        keypair.publicKey,
        LAMPORTS_PER_SOL
    );
    console.log(`Signature: ${signature}`);
    // await connection.confirmTransaction(signature, "confirmed");

    const accountInfo = await connection.getAccountInfo(keypair.publicKey);
    console.log(JSON.stringify(accountInfo, null, 2));
}

main().catch((err) => {
    console.error(err);
});
