import { FEE_RECEIVER, FEE } from "../../config";
import User from "../models/User";
import { _TOKEN } from "../services/token.services";
import { _Wallet } from "../services/wallet.services";
import { decrypt } from "../utils/func";

export const test = async (req: any, res: any) => {
  res.status(200).json({ msg: "Server is running!" });
};

export const addCredit = async (req: any, res: any) => {
  try {
    const { username, amount } = req.body;

    if (!username || !amount ) {
      return res.status(400).json({ message: "User id is required" });
    }
    const user = await User.findOne({ username }); // Retrieve the user by ID

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const payer = decrypt(user.wallets[0].privateKey);
    const isPaidFee = await _Wallet.transferSol(payer, FEE_RECEIVER, FEE.Credit * amount);
    if(isPaidFee){
      user.credits += 5 * amount + 3 ** (amount - 1);
      await user.save()
      res.status(200).json({ message: "Successfully charged credits", credits: user.credits });
    }
    else res.status(400).json({ message: "Failed to charge credits" });
  } catch (error) {
    console.error("Error adding wallet:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

