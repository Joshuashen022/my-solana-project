import { blake3 } from "@noble/hashes/blake3.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { 
    getPublicKey, 
    sign, 
    verify,
    utils ,
    getPublicKeyAsync, 
    signAsync, 
} from '@noble/ed25519';

export function computeBlake3Hash(data) {
    return blake3(data)
}

export async function getPublicKeyHelper(privateKey) {
    return await getPublicKeyAsync(privateKey);
}

export async function signHelper(message, privateKey) {
    return await signAsync(message, privateKey);
}

export async function verifyHelper(signature, message, publicKey) {
    return await verifyAsync(signature, message, publicKey);
}

export async function ed25519Example() {
    // 生成随机私钥（32字节）
    const privateKey = utils.randomPrivateKey();
    
    // 从私钥生成公钥
    const publicKey = await getPublicKey(privateKey);
    
    const message = 'Hello, Ed25519!';
    const messageBytes = new TextEncoder().encode(message);
    
    // 创建签名
    const signature = await sign(messageBytes, privateKey);
    
    console.log('Private Key (hex):', utils.bytesToHex(privateKey));
    console.log('Public Key (hex):', utils.bytesToHex(publicKey));
    console.log('Signature (hex):', utils.bytesToHex(signature));
    
    // 验证签名
    const isValid = await verify(signature, messageBytes, publicKey);
    console.log('Signature valid:', isValid);
    
    return { privateKey, publicKey, signature };
  }