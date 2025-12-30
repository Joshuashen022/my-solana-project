import { blake3 } from "@noble/hashes/blake3.js";
import { bytesToHex } from "@noble/hashes/utils.js";

export function computeBlake3Hash(data) {
    return  blake3(data)
}