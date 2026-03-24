import User from "../models/User";
import { _Wallet } from "../services/wallet.services";
import { decrypt } from "../utils/func";

export const test = async (req: any, res: any) => {
  res.status(200).json({ msg: "Server is running!" });
};

export const add = async (req: any, res: any) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ message: "Username is required" });
    }
    const user = await User.findOne({ username }); // Retrieve the user by ID

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.wallets.length >= 4) {
      return res
        .status(400)
        .json({ message: "You have reached the maximum number of wallets" });
    }

    const _wallet = await _Wallet.create();

    const walletExists = user.wallets.some(
      (wallet) => wallet.address === _wallet.address
    );
    if (walletExists) {
      return res.status(400).json({ message: "Wallet address already exists" });
    }
    // console.log(_wallet);
    user.wallets.push(_wallet);
    await user.save();

    res.status(201).json({ message: "Wallet added successfully" });
  } catch (error) {
    console.error("Error adding wallet:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteWallet = async (req: any, res: any) => {
  try {
    const { username, wa } = req.body;
    const user = await User.findOne({ username }); // Retrieve the user by ID
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const walletIndex = user.wallets.findIndex(
      (wallet) => wallet.address === wa
    );
    if (walletIndex === 0) {
      return res.status(403).json({ message: "Cannot delete the first wallet" });
    }
    if (walletIndex === -1) {
      return res.status(404).json({ message: "Wallet not found" });
    }
    user.wallets.splice(walletIndex, 1);
    await user.save();
    res.status(200).json({ message: "Wallet deleted successfully" });
  } catch (error) {
    console.error("Error adding wallet:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

export const refresh = async (req: any, res: any) => {
  try {
    const address = req.query.address;

    if (!address) {
      return res.status(400).json({ message: "Address is required" });
    }
    
    const balance = await _Wallet.getBalance(address);
    // user.wallets.map(async (wallet: any) => {
    //   if (wallet.address === address) {
    //     wallet.balance = balance;
    //   }
    // });
    // await user.save();
    res.status(201).json({ message: "Wallet added successfully", balance });
  } catch (error) {
    console.error("Error adding wallet:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const withDraw = async (req: any, res: any) => {
  try {
    const { username, fromAddresses, toAddress } = req.body;

    if (!username || !fromAddresses || !toAddress) {
      return res.status(400).json({ message: "Invalid params" });
    }

    const user = await User.findOne({ username }); // Retrieve the user by ID
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const fromWallets = user.wallets.filter((wallet) =>
      fromAddresses.some((address: string) => address === wallet.address)
    );
    if (!fromWallets) {
      return res.status(400).json({ message: "Invalid fromAddresses" });
    }
    for(const from of fromWallets){
      const isSucceed = await _Wallet.withDraw(decrypt(from.privateKey), toAddress);
      if(isSucceed){
        console.log('- Withdrawed from ', from.address);
      }else{
        return res.status(500).json({ message: "- Failed withdraw" });
      }
    }

    res.status(200).json({ message: "Withdraw Successfully" });
  } catch (error) {
    console.error("Error Withdraw:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const distribute = async (req: any, res: any) => {
  try {
    const { username, fromAddress, toAddresses, amount } = req.body;

    if (!username || !fromAddress || !toAddresses) {
      return res.status(400).json({ message: "Invalid params" });
    }

    const user = await User.findOne({ username }); // Retrieve the user by ID
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const fromWallet = user.wallets.find((wallet) => wallet.address === fromAddress);
    if(!fromWallet){
      return res.status(400).json({ message: "Invalid fromAddress" });
    }
    const toWallets = user.wallets.filter((wallet) =>
      toAddresses.some((address: string) => address === wallet.address)
    );
    if (!toWallets) {
      return res.status(400).json({ message: "Invalid toAddresses" });
    }
    
    for(const to of toWallets){
      const isSucceed = await _Wallet.transferSol(decrypt(fromWallet.privateKey), to.address, amount);
      if(isSucceed)
        console.log('- distributed to ', to.address);
      else
        return res.status(500).json({ message: "Failed distribute" });
    }

    res.status(200).json({ message: "distributed Successfully" });
  } catch (error) {
    console.error("Error Distribute:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const consolidate = async (req: any, res: any) => {
  try {
    const { username, fromAddress, toAddresses, amount } = req.body;

    if (!username || !fromAddress || !toAddresses) {
      return res.status(400).json({ message: "Invalid params" });
    }

    const user = await User.findOne({ username }); // Retrieve the user by ID
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const toWallets = user.wallets.filter((wallet) =>
      toAddresses.some((address: string) => address === wallet.address)
    );
    if (!toWallets) {
      return res.status(400).json({ message: "Invalid toAddresses" });
    }

    res.status(200).json({ message: "Withdraw Successfully" });
  } catch (error) {
    console.error("Error Withdraw:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};