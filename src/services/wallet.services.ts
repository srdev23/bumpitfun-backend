import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
} from "@solana/web3.js";
import base58 from "bs58";
import { connection, FEE } from "../../config";
import { getJitoTipAccount, sendBundle } from "./jito/jito.service";

export const _Wallet = {
  create: async (): Promise<{ address: string; privateKey: string }> => {
    const keypair = Keypair.generate();
    const address = keypair.publicKey.toString();
    const privateKey = base58.encode(keypair.secretKey);
    return { address, privateKey };
  },

  withDraw: async (privateKey: string, toAddress: string): Promise<boolean> => {
    // Get the balance of the account
    const keypair = Keypair.fromSecretKey(base58.decode(privateKey));
    const balance = await connection.getBalance(keypair.publicKey);
    const transferSol = (balance - FEE.Jito - 5000) / LAMPORTS_PER_SOL;
    console.log("- Withdraw Sol", transferSol);
    if (transferSol <= 0) {
      console.log("Insufficient balance");
      return false;
    }
    return await _Wallet.transferSol(privateKey, toAddress, transferSol);
  },

  transferSol: async (
    privateKey: string,
    toAddress: string,
    amount: number
  ): Promise<boolean> => {
    try {
      const keypair = Keypair.fromSecretKey(base58.decode(privateKey));
      const balance = await connection.getBalance(keypair.publicKey);
      if (balance < amount * LAMPORTS_PER_SOL || balance <= FEE.Jito + 10000) {
        console.error("* Insufficient balance");
        return false;
      }

      const lamports = Math.floor(amount * LAMPORTS_PER_SOL);
      const instructions = [
        SystemProgram.transfer({
          fromPubkey: keypair.publicKey,
          toPubkey: new PublicKey(toAddress),
          lamports,
        }),
        SystemProgram.transfer({
          fromPubkey: keypair.publicKey,
          toPubkey: getJitoTipAccount(),
          lamports: FEE.Jito,
        }),
      ];

      // const fee = await txn.getEstimatedFee(connection);
      // const signature = await sendAndConfirmTransaction(
      //   connection,
      //   txn,
      //   [keypair]
      // );
      const isSucceed = await sendBundle(instructions, keypair);
      console.log(
        `- ${
          isSucceed ? "Succeed" : "Failed"
        } transferring ${amount} SOL from ${keypair.publicKey.toBase58()} to ${toAddress}`
      );
      return isSucceed;
    } catch (error) {
      console.error("Error transferring:", error);
      return false;
    }
  },

  getBalance: async (address: string): Promise<number> => {
    try {
      const balance = await connection.getBalance(new PublicKey(address));
      return balance / LAMPORTS_PER_SOL;
    } catch (e) {
      return 0;
    }
  },
};
