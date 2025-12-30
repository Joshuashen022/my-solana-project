// BLAKE3 的核心优势
use blake3;

fn blake3_features() {
    let data = b"Hello, Solana BLAKE3!";
    let hash = blake3::hash(data);
    println!("hash: {:?}", hash.as_bytes());
    // hash: [164, 33, 213, 22, 65, 181, 81, 203, 200, 15, 145,
    // 118, 231, 131, 126, 131, 203, 55, 181, 149, 145, 175, 145,
    // 142, 93, 184, 145, 19, 224, 66, 165, 73]
}


fn main() {
    blake3_features();
    println!("Hello, world!");
}
