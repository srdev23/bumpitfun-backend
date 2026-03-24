import { Keypair, PublicKey } from "@solana/web3.js";
import { connection, SPEED } from "../../../config";
import base58 from "bs58";
import { bumpToken, getPumpData } from "./bump.swap";
import { sleepTime } from "./utils";

export class _BUMP {
  isRunning: boolean;
  wallet: Keypair;
  mint: PublicKey;
  amount: number;
  speed: number;

  constructor(
    privateKey: string,
    ca: string,
    min: number,
    max: number,
    amount: number,
    speed: string,
    isRandom: boolean
  ) {
    this.mint = new PublicKey(ca);
    this.wallet = Keypair.fromSecretKey(base58.decode(privateKey));
    this.isRunning = false;
    if (isRandom) {
      this.amount = Math.floor(Math.random() * (max - min)) + min;
    } else this.amount = amount;
    switch (speed) {
      case SPEED.Slow:
        this.speed = 20 * 1000;
        break;
      case SPEED.Normal:
        this.speed = 10 * 1000;
        break;
      case SPEED.Fast:
        this.speed = 5 * 1000;
        break;
      case SPEED.Fatest:
        this.speed = 0;
        break;
      default:
        this.speed = 0;
    }
  }

  async start(){
    this.isRunning = true;
    await this.startPump();
  }

  async stop() {
    this.isRunning = false;
  }

  async startPump(){
    const pumpData = await getPumpData(this.mint);
    if(!pumpData || pumpData.virtualSolReserves === 0)
      return;
    console.log(pumpData);
    while (this.isRunning) {
      console.log("Bumping token...");
      await bumpToken(this.wallet, this.mint, pumpData, this.amount);
      await sleepTime(this.speed);
    }
  }
}
