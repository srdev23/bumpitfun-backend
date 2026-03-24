import { FEE_RECEIVER, FEE } from "../../config";
import User from "../models/User";
import { _TOKEN } from "../services/token.services";
import { _Wallet } from "../services/wallet.services";
import { decrypt } from "../utils/func";

export const getTokenInfo = async (req: any, res: any) => {
  try {
    const ca = req.query.ca;
    if (!ca) {
      return res.status(400).json({ message: "CA is required" });
    }
    const tokenInfo = await _TOKEN.getInfo(ca);
    res.status(200).json({ msg: "Got token info successfully!", tokenInfo });
  } catch (error) {
    console.error("Error getTokenInfo:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const addToken = async (req: any, res: any) => {
  console.log('Add token API');
  try {
    const { username, ca } = req.body;

    if (!username) {
      return res.status(400).json({ message: "Username is required" });
    }
    const user = await User.findOne({ username }); // Retrieve the user by ID

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const tokenExist = user.tokens.some((token: any) => token.ca === ca);
    if (tokenExist) {
      return res.status(400).json({ message: "Token already exists" });
    }
    const pumpData = await (await fetch(`https://frontend-api.pump.fun/coins/${ca}`)).json();
    if(pumpData.statusCode === 500 || pumpData.complete)
      return res.status(400).json({ message: "Invalid token" });
    const payer = decrypt(user.wallets[0].privateKey);
    const isPaidFee =  await _Wallet.transferSol(payer, FEE_RECEIVER, FEE.Token);
    if (isPaidFee) {
      // console.log(_wallet);
      const tokenInfo = await _TOKEN.getInfo(ca);
      if (tokenInfo.name === '')
        return res.status(400).json({ message: "Invalid token" });
      else {
        user.tokens.push({ ca, name: tokenInfo.name, symbol: tokenInfo.symbol, image: tokenInfo.image });
        await user.save();
        return res.status(201).json({ message: "Token added successfully" });
      }
    }
    res.status(400).json({ message: "Insufficient balance" });
  } catch (error) {
    console.error("Error adding token:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const comment = async (req: any, res: any) => {
  try {
    const { username, ca, comment } = req.body;

    if (!username || !ca || !comment) {
      return res.status(400).json({ message: "Invalid params" });
    }

    const user = await User.findOne({ username }); // Retrieve the user by ID
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const payer = decrypt(user.wallets[0].privateKey);
    // await _TOKEN.addComment();
    user.credits -= 1;
    await user.save();

    res.status(200).json({ message: "Comment successfully" });
  } catch (error) {
    console.error("Error Withdraw:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
