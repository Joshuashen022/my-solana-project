import { Keypair, } from "@solana/web3.js";
import dotenv from "dotenv";
dotenv.config();

const secretKey = process.env.SOLANA_SECRET_KEY || "";

export async function generateNewKey() {
    const keypair = Keypair.generate();
    console.log(`Public Key: ${keypair.publicKey}`);
    
    const secretKeyString =  Buffer.from(keypair.secretKey).toString('hex')
    console.log(`Secret Key: ${secretKeyString}`);
    
    // Decode hex string back to Uint8Array
    const decodedSecretKey = new Uint8Array(Buffer.from(secretKeyString, 'hex'));
    if (!(JSON.stringify(decodedSecretKey) === JSON.stringify(keypair.secretKey))) {
        throw new Error(`Keys do not match`);
    } 

    return decodedSecretKey;
}

export async function loadKey(secretKey: string) {
    const decodedSecretKey = new Uint8Array(Buffer.from(secretKey, 'hex'));
    console.log(decodedSecretKey);
    const keypair = Keypair.fromSecretKey(decodedSecretKey);
    console.log(`Public Key: ${keypair.publicKey}`);
}


async function main() {
    await loadKey(secretKey)
}

main().catch((err) => {
    console.error(err);
});
