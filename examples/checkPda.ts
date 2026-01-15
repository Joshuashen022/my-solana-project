import { PublicKey } from "@solana/web3.js";
import dotenv from "dotenv";
dotenv.config();

/**
 * 检查一个地址是否是 PDA (Program Derived Address)
 *
 * PDA 的特点：
 * - 不在椭圆曲线上 (isOnCurve = false)
 * - 由程序 ID 和 seeds 派生而来
 * - 没有对应的私钥
 *
 * @param address - 要检查的 Solana 地址（字符串或 PublicKey）
 * @returns {boolean} 如果是 PDA 返回 true，否则返回 false
 */
function isPDA(address: string | PublicKey): boolean {
  try {
    const pubkey = typeof address === "string" ? new PublicKey(address) : address;
    // PDA 不在椭圆曲线上，所以 isOnCurve 返回 false
    return !PublicKey.isOnCurve(pubkey);
  } catch (error) {
    console.error("无效的地址:", error);
    return false;
  }
}

/**
 * 验证一个地址是否是 PDA，并显示详细信息
 *
 * @param address - 要检查的 Solana 地址
 */
function checkPDA(address: string) {
  try {
    const pubkey = new PublicKey(address);
    const onCurve = PublicKey.isOnCurve(pubkey);
    const isPDAAddress = !onCurve;

    console.log("\n=== PDA 检查结果 ===");
    console.log("地址:", address);
    console.log("Base58:", pubkey.toBase58());
    console.log("是否在椭圆曲线上:", onCurve);
    console.log("是否是 PDA:", isPDAAddress);

    if (isPDAAddress) {
      console.log("✓ 这是一个 PDA (Program Derived Address)");
      console.log("  - PDA 没有对应的私钥");
      console.log("  - PDA 由程序 ID 和 seeds 派生");
      console.log("  - 只有派生它的程序可以为其签名");
    } else {
      console.log("✗ 这不是一个 PDA");
      console.log("  - 这是一个普通地址（Keypair 地址）");
      console.log("  - 有对应的私钥");
      console.log("  - 可以通过私钥签名");
    }

    return isPDAAddress;
  } catch (error: any) {
    console.error("错误: 无效的地址格式");
    console.error("详情:", error.message);
    return false;
  }
}

/**
 * 批量检查多个地址
 *
 * @param addresses - 要检查的地址数组
 */
function checkMultiplePDAs(addresses: string[]) {
  console.log("\n=== 批量 PDA 检查 ===\n");
  addresses.forEach((address, index) => {
    console.log(`[${index + 1}]`);
    checkPDA(address);
    console.log("");
  });
}

async function main() {
  // 从命令行参数获取地址，如果没有则使用示例地址
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log("用法: ts-node checkPda.ts <address1> [address2] ...");
    console.log("\n示例:");
    console.log("  ts-node checkPda.ts 11111111111111111111111111111111");
    console.log("  ts-node checkPda.ts <your-pda-address>");
    console.log("\n使用示例地址进行演示:\n");

    // 示例地址
    const exampleAddresses = [
      "11111111111111111111111111111111", // System Program (不是 PDA)
      "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", // Token Program (不是 PDA)
    ];

    // 尝试从环境变量获取程序 ID 来生成一个 PDA 示例
    const programId = process.env.PROGRAM_ID;
    if (programId) {
      try {
        const pubkey = new PublicKey(programId);
        // 生成一个示例 PDA
        const [pda] = PublicKey.findProgramAddressSync([Buffer.from("example")], pubkey);
        exampleAddresses.push(pda.toBase58());
      } catch (e) {
        // 忽略错误
      }
    }

    checkMultiplePDAs(exampleAddresses);
  } else {
    // 检查命令行提供的地址
    if (args.length === 1) {
      checkPDA(args[0]);
    } else {
      checkMultiplePDAs(args);
    }
  }
}

// 运行脚本
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
