import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User";
import { JWT_TOKEN_EXP, JWT_SECRETE } from "../../config";
// import { sendMail } from "../utils/func";
import { _Wallet } from "../services/wallet.services";
import { _TOKEN } from "../services/token.services";

export const test = async (req: any, res: any) => {
  res.status(200).json({ msg: "Server is running!" });
};

export const register = async (req: any, res: any) => {
  try {
    const { username, email, password } = req.body;
    
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });

    if (existingUser) {
      if (existingUser.email === email) {
        return res.status(403).json({ msg: "Email already exists." });
      }
      if (existingUser.username === username) {
        return res.status(403).json({ msg: "Username already exists." });
      }
    }

    const token = jwt.sign({ email }, JWT_SECRETE, { expiresIn: JWT_TOKEN_EXP });
    // const verificationLink = `${process.env.serverURL}/api/v1/auth/verify/?token=${token}`;
    // console.log("verification Link: ", verificationLink);
    // sendMail(email, verificationLink);

    const wallet = await _Wallet.create();

    const newUser = new User({
      email: email,
      username: username,
      password: password,
      wallets: {
        address: wallet.address,
        privateKey: wallet.privateKey
      }
    });

    await newUser.save();

    res.status(200).json({ msg: "Successfully registered!", token: token });
  } catch (error) {
    res.status(500).json({ msg: "Internal server ERROR!", error });
  }
};

export const verify_email = async (req: any, res: any) => {
  const token = req.query.token;

  jwt.verify(token, JWT_SECRETE, async (err: any, decoded: any) => {
    if (err) {
      console.log('Invalid token.');
    }
    const { email } = decoded;
    try {
      const updatedUser = await User.findOneAndUpdate(
        { email },
        { verifiedUser: true },
        { new: true }
      )

      if (updatedUser) {
        console.log("User verified successfully.");
        return res.redirect(`${process.env.clientURL}`);
      } else {
        console.log("User not verified.");
        return res.redirect(`${process.env.clientURL}/verify`);
      }
    } catch (err) {
      console.error(err);
    }
  });
}

export const login = async (req: any, res: any) => {
  try {
    const { username, password, isRemember } = req.body;
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ msg: "User not found." });
    }
    const isMatch = await bcrypt.compare(password, user.password);

    if (isMatch && user.verifiedUser) {
      await User.findOneAndUpdate(
        { username },
        { isRemember: isRemember },
        { new: true }
      );
      // Create JWT payload
      const payload = {
        _id: user._id,
        email: user.email,
      };
      // Sign token
      jwt.sign(payload, JWT_SECRETE, { expiresIn: JWT_TOKEN_EXP }, (err, token) => {
        if (err) throw err;
        res.status(200).json({ success: true, token: token });
      });
    } else if (isMatch && !user.verifiedUser) {
      res.status(201).json({ success: false });
    } else {
      res.status(401).json({ msg: "Password Incorrect" });
    }
  } catch (error) {
    res.status(500).json({ msg: "Internal server ERROR!", error });
  }
};

export const verifyAuthToken = async (req: any, res: any) => {
  try {
    const token = req.body.token;
    console.log("Verify Auth token: ", token);
    jwt.verify(token, JWT_SECRETE, async (err: any, decoded: any) => {
      if (err) {
        console.log("Invalid token.", err);
        return res.status(401).json({ msg: "Invalid token." });
      }
      const email = decoded?.email;
      
      if (!email) {
        return res.status(404).json({ msg: "User not found with token." });
      }
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({ msg: "User not found." });
      }
      if (!user.verifiedUser) {
        return res.status(201).json({ msg: "User not verified." });
      }
      return res.status(200).json({ msg: "Token is valid." });
    })
  } catch (error) {
    res.status(500).json({ msg: "Internal server ERROR!", error });
  }
}

export const getUserData = async (req: any, res: any) => {
  try {
    const token = req.body.token;
    jwt.verify(token, JWT_SECRETE, async (err: any, decoded: any) => {
      if (err) {
        res.status(401).json({ msg: "Invalid token." });
      }
      const email = decoded.email;
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({ msg: "User not found." });
      }

      const walletsInfo = await Promise.all(
        user.wallets.map(async (wallet) => {
          const balance = await _Wallet.getBalance(wallet.address);
          return { address: wallet.address, balance };
        })
      );

      // const tokensInfo = await Promise.all(
      //   user.tokens.map(async (token) => {
      //     const tokenInfo = await _TOKEN.getInfo(token);
      //     return { ca: token, info: tokenInfo };
      //   })
      // )
      const userData = {
        username: user.username,
        wallets: walletsInfo,
        tokens: user.tokens,
        credits: user.credits,
        verified: user.verifiedUser,
        isRemember: user.isRemember
      };
      res.status(200).json({ userData });
    });

  } catch (error) {
    res.status(500).json({ msg: "Internal server ERROR!", error });
  }
};

// export { test, register, login, googleSignIn };
