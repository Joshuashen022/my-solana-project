// simple-test.ts
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { MyProject } from "../target/types/my_project";
import { BN } from "bn.js";
import dotenv from "dotenv";
dotenv.config();

const secretKey = process.env.SOLANA_SECRET_KEY || "";

async function main() {
  // 连接到本地验证器
  const connection = new Connection("http://localhost:8899", "confirmed");
  const decodedSecretKey = new Uint8Array(Buffer.from(secretKey, 'hex'));
  const keypair = Keypair.fromSecretKey(decodedSecretKey);
  // 使用默认钱包或自定义钱包
  const wallet = new anchor.Wallet(keypair);
  console.log("Wallet Address:", wallet.publicKey.toString());
  const provider = new anchor.AnchorProvider(connection, wallet);
  anchor.setProvider(provider);

  // 程序ID - 从Anchor.toml或部署输出中获取
  const PROGRAM_ID = new PublicKey("GhT9px93wzhk8TB9rjP5jMntfzvBrrbaNyUByDcM9SHR");
  
  // 加载IDL
  const idl = await Program.fetchIdl(PROGRAM_ID, provider);
  
  if (!idl) {
    throw new Error("无法获取IDL，请确保程序已部署");
  }

  const program = new Program<MyProject>(idl, provider);

  console.log("连接信息:");
  console.log("  钱包地址:", wallet.publicKey.toString());
  console.log("  程序ID:", PROGRAM_ID.toString());

  // 测试初始化
  const newAccount = keypair.publicKey;
  const initialValue = new BN(42);

  console.log("\n正在初始化账户...");
  console.log("  新账户地址:", newAccount.toString());
  console.log("  初始值:", initialValue.toString());

  try {
    const tx = await program.methods
      .initialize(initialValue)
      .accounts({
        newAccount: newAccount,
      })
      .signers([keypair])
      .rpc();

    console.log("交易成功! 签名:", tx);

    // 获取账户数据
    const accountData = await program.account.newAccount.fetch(newAccount);
    console.log("账户数据:");
    console.log("  存储的值:", accountData.data.toString());

  } catch (error: any) {
    console.error("交易失败:", error.message);
    if (error.logs) {
      console.error("日志:");
      error.logs.forEach((log: string) => console.error("  ", log));
    }
  }
}

// 运行脚本
main().catch(console.error);