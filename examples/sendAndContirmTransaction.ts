import {
    LAMPORTS_PER_SOL,
    SystemProgram,
    Transaction,
    sendAndConfirmTransaction,
    Keypair,
    Connection,
    PublicKey
} from "@solana/web3.js";
  
import dotenv from "dotenv";
dotenv.config();
  
const secretKey = process.env.SOLANA_SECRET_KEY || "";

const devRPC = process.env.SOLANA_RPC || "";


async function main() {

  const connection = new Connection(devRPC, "confirmed");
  
  const decodedSecretKey = new Uint8Array(Buffer.from(secretKey, 'hex'));
  const sender = Keypair.fromSecretKey(decodedSecretKey);
  const receiver = new PublicKey("F9Tv4kWU7LKKk22JhRaacRj3gE9dtP9XU8aTapViGuk4");

  console.log("Sender Balance:", `${(await connection.getBalance(sender.publicKey)) / LAMPORTS_PER_SOL}`);
  console.log("Receiver Balance:", `${(await connection.getBalance(receiver)) / LAMPORTS_PER_SOL}`);
  
  const transferInstruction = SystemProgram.transfer({
    fromPubkey: sender.publicKey,
    toPubkey: receiver,
    lamports: 0.01 * LAMPORTS_PER_SOL
  });
  
  const transaction = new Transaction().add(transferInstruction);
  
  const transactionSignature = await sendAndConfirmTransaction(
    connection,
    transaction,
    [sender]
  );
  
  console.log("Transaction Signature:", `${transactionSignature}`);
  
  
  console.log("Sender Balance:", `${(await connection.getBalance(sender.publicKey)) / LAMPORTS_PER_SOL}`);
  console.log("Receiver Balance:", `${(await connection.getBalance(receiver)) / LAMPORTS_PER_SOL}`);
}

main().catch((err) => {
    console.error(err);
});