import { SPEED } from "../../config";
import User from "../models/User";
import { bumpManager } from "../services/bump.manager";
import { _BUMP } from "../services/bump/bump";
import { _TOKEN } from "../services/token.services";
import { _Wallet } from "../services/wallet.services";
import { decrypt } from "../utils/func";

export const test = async (req: any, res: any) => {
  res.status(200).json({ msg: "Server is running!" });
};

export const start = async (req: any, res: any) => {
  try {
    const { username, ca, address, min, max, amount, speed, random } = req.body;
    if (!username || !ca || !address || !min || ! max || !amount || !speed) {
      return res.status(400).json({ message: "User id is required" });
    }
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    let speedStr = '';
    switch(speed){
      case 1: 
        speedStr = SPEED.Slow; break;
      case 2:
        speedStr = SPEED.Normal; break;
      case 3:
        speedStr = SPEED.Fast; break;
      case 4:
        speedStr = SPEED.Fatest; break;
    }

    const payer = user.wallets.find(wallet => wallet.address === address);
    if (!payer) {
      return res.status(400).json({ message: "Invalid wallet address" });
    }
    const privateKey = decrypt(payer.privateKey);
    const bump = new _BUMP(privateKey, ca, min, max, amount, speedStr, random);
    const bumpKey = `${username}_${ca}_${address}`; // Create a unique key for this bump instance
    
    bumpManager.addBump(bumpKey, bump);
    bump.start()
    res.status(201).json({ message: "Success", tokens: user.tokens });
  } catch (error) {
    console.error("Error bumping start:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const stop = async (req: any, res: any) => {
  try {
    const { username, ca, address } = req.body;
    if (!username || !ca || !address ) {
      return res.status(400).json({ message: "User id is required" });
    }

    const bumpKey = `${username}_${ca}_${address}`; // Create a unique key for this bump instance
    const bump = bumpManager.getBump(bumpKey);
    if (bump) {
      await bump.stop();
      bumpManager.removeBump(bumpKey);
      res.status(200).json({ message: "Bump stopped successfully" });
    } else {
      res.status(404).json({ message: "Bump instance not found" });
    }
  } catch (error) {
    console.error("Error bumping stop:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
