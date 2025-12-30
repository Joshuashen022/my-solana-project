// simple-test.ts
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, Ed25519Program, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { MyProject } from "../target/types/my_project";
import { BN } from "bn.js";
import dotenv from "dotenv";
import { 
    getPublicKeyAsync, 
    signAsync, 
} from '@noble/ed25519';

dotenv.config();

const secretKey = process.env.SOLANA_SECRET_KEY || "";

async function call() {

  const connection = new Connection("http://localhost:8899", "confirmed");
  const decodedSecretKey = new Uint8Array(Buffer.from(secretKey, 'hex'));
  const keypair = Keypair.fromSecretKey(decodedSecretKey);

  const wallet = new anchor.Wallet(keypair);
  console.log("Wallet Address:", wallet.publicKey.toBytes().toString());
  const provider = new anchor.AnchorProvider(connection, wallet);
  anchor.setProvider(provider);

  const privateSeed = decodedSecretKey.slice(0, 32);   
  const publicKey = await getPublicKeyAsync(privateSeed);
  const message = 'Hello, Ed25519!';
  const messageBytes = new TextEncoder().encode(message);

  const signature = await signAsync(messageBytes, privateSeed);
  const instruction = Ed25519Program.createInstructionWithPublicKey({
    publicKey: publicKey,
    // message: messageBytes,
    message: new TextEncoder().encode('Hello2, Ed25519!'),
    signature: signature,
  });
  const transaction = new Transaction().add(instruction);
  // console.log("Transaction:", transaction);
  try {
    const transactionSignature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [keypair]
    );
    console.log("Transaction Signature:", transactionSignature);
  } catch (error: any) {
    // 1. Check if it's a SendTransactionError
    if (error.logs) {
      console.log("--- PROGRAM LOGS ---");
      console.log(error.logs); 
    }

    // 2. Log the raw error message
    console.error("Simulation Error:", error.message);

    // 3. If it's a precompile error 0x2, inspect your data layout
    if (error.message.includes('0x2')) {
      console.error("DEBUG: Your Ed25519 instruction data is malformed.");
      console.log("Ensure your offsets (Signature, Pubkey, Message) are calculated correctly.");
    }
  }

}
async function main() {
  await call();
}
// 运行脚本
main().catch(console.error);