import mongoose from "mongoose";
import bcrypt from "bcrypt";
import CryptoJS from "crypto-js";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      validate: {
        validator: (v: string) =>
          /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(v),
        message: (props: any) => `${props.value} is not a valid email address!`,
      },
    },
    password: {
      type: String,
      required: true,
    },
    wallets: [
      {
        address: {
          type: String,
          required: true,
        },
        privateKey: {
          type: String,
          required: true,
        },
      },
    ],
    tokens: [
      {
        ca: {
          type: String,
          required: true,
        },
        name: {
          type: String,
          required: true,
        },
        symbol: {
          type: String,
          required: true,
        },
        image: {
          type: String,
        },
      },
    ],
    credits: {
      type: Number,
      default: 0,
      min: 0,
    },
    verifiedUser: {
      type: Boolean,
      default: true,
    },
    isRemember: {
      type: Boolean,
      default: false,
    }
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
    const passwordGenSalt = bcrypt.genSaltSync(10);
    this.password = bcrypt.hashSync(this.password, passwordGenSalt);
  }

  if (this.wallets) {
    for (let wallet of this.wallets) {
      if (wallet.isNew) {
        const secretKey = process.env.SECRET_KEY || ''; // Use a secure key
        wallet.privateKey = CryptoJS.AES.encrypt(wallet.privateKey, secretKey).toString();
      }
    }
  }

  next();
});
const User = mongoose.model("User", userSchema);
export default User;
