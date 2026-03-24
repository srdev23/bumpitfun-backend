import { Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import dotenv from 'dotenv';
dotenv.config();

const RPC_URL = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
export const connection = new Connection(RPC_URL);
export const MONGO_URI = process.env.MONGO_URI || '';
export const PORT = process.env.PORT || 3000;

export const JWT_SECRETE = process.env.JWT_SECRETE || '';
export const FEE_RECEIVER = process.env.FEE_RECEIVER || '';
export const JWT_TOKEN_EXP = '24h';

export const FEE = {
    Token: 0.00001999,
    Credit: 0.00001,
    Jito: 0.00003 * LAMPORTS_PER_SOL
}

export const SPEED = {
    Slow:'slow',
    Normal: 'normal',
    Fast: 'fast',
    Fatest: 'fastest'
}

export const clientURL = 'https://bumpitfun.vercel.app';