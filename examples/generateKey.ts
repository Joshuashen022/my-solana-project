import { Keypair, } from "@solana/web3.js";
import dotenv from "dotenv";
dotenv.config();

import { 
    getPublicKeyAsync, 
    signAsync, 
    verifyAsync ,
    utils 
} from '@noble/ed25519';

const secretKey = process.env.SOLANA_SECRET_KEY || "";

/**
 * Parses and validates a Solana private key in the extended 64-byte format.
 * 
 * Solana uses an extended Ed25519 key format where:
 * - Bytes 0-31: The 32-byte private key seed (actual signing secret)
 * - Bytes 32-63: The corresponding 32-byte public key
 * 
 * This function:
 * 1. Validates the key is exactly 64 bytes
 * 2. Extracts the private seed and expected public key
 * 3. Recomputes the public key from the private seed using Ed25519
 * 4. Verifies the computed public key matches the embedded public key
 * 5. Returns the parsed components for cryptographic operations
 * 
 * The 32-byte private seed is compatible with libraries like @noble/ed25519,
 * while the 64-byte format is standard for Solana key storage and transmission.
 * 
 * @param secretKey - 64-byte Uint8Array containing Solana keypair in extended format
 * @throws {Error} If key is not 64 bytes or public key verification fails
 */
export async function parseSolanaPrivateKey(secretKey: string) {
    const solanaKey = new Uint8Array(Buffer.from(secretKey, 'hex'));

    if (solanaKey.length !== 64) {
      throw new Error('Solana private key must be 64 bytes');
    }
    
    const privateSeed = solanaKey.slice(0, 32);   
    const expectedPublicKey = solanaKey.slice(32, 64); 
    console.log("expectedPublicKey:", expectedPublicKey.toString());
    
    const actualPublicKey = await getPublicKeyAsync(privateSeed);
    
    const publicKeysMatch = expectedPublicKey.toString() === actualPublicKey.toString();
    
    if (!publicKeysMatch) {
      throw new Error('Invalid Solana keypair: public key mismatch');
    }
}

/**
 * Generates a new Ed25519 keypair and returns the private key, public key, and signature.
 * @param secretKey - 64-byte Uint8Array containing Solana keypair in extended format
 * @returns {Promise<{privateKey: Uint8Array, publicKey: Uint8Array, signature: Uint8Array}>}
 */
export async function ed25519Signature(secretKey: string) {
    
    const decodedSecretKey = new Uint8Array(Buffer.from(secretKey, 'hex'));

    const privateSeed = decodedSecretKey.slice(0, 32);   
  
    const publicKey = await getPublicKeyAsync(privateSeed);
    if (publicKey.toString() !== decodedSecretKey.slice(32, 64).toString()) {
        throw new Error("Public key mismatch");
    }
    const message = 'Hello, Ed25519!';
    const messageBytes = new TextEncoder().encode(message);
    
    const signature = await signAsync(messageBytes, privateSeed);
    
    console.log('Private Key (hex):', Buffer.from(privateSeed).toString('hex'));
    console.log('Public Key (hex):', Buffer.from(publicKey).toString('hex'));
    console.log('Signature (hex):', Buffer.from(signature).toString('hex'));
    
    const isValid = await verifyAsync(signature, messageBytes, publicKey);
    if (!isValid) {
        throw new Error("Signature invalid");
    }
    console.log('Signature valid: true');
    return { privateKey: privateSeed, publicKey: publicKey, signature: signature };
}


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
    // await parseSolanaPrivateKey(secretKey)
}

main().catch((err) => {
    console.error(err);
});
