import { BN } from "bn.js";
import {
  ComputeBudgetProgram,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  sendAndConfirmTransaction,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import * as spl from "@solana/spl-token";
import {
  EVENT_AUTHORITY,
  PUMP_FEE_RECIPIENT,
  GLOBAL,
  PUMP_FUN_PROGRAM,
  RENT,
  SYSTEM_PROGRAM_ID,
} from "./constants";
import { bufferFromUInt64, readBigUintLE, sleepTime } from "./utils";
import { Transaction } from "@solana/web3.js";
import { connection, FEE } from "../../../config";
import { getJitoTipAccount, sendBundle } from "../jito/jito.service";

type PumpData = {
  bondingCurve: PublicKey;
  associatedBondingCurve: PublicKey;
  virtualSolReserves: number;
  virtualTokenReserves: number;
};

type BuyInsParam = {
  mint: PublicKey;
  keypair: Keypair;
  bondingCurve: PublicKey;
  associatedBondingCurve: PublicKey;
  maxSol: number;
  splOut: number;
};

type SellInsParam = {
  mint: PublicKey;
  keypair: Keypair;
  bondingCurve: PublicKey;
  associatedBondingCurve: PublicKey;
  splIn: number;
};

function getTokenAmount(pumpData: PumpData, solIn: number): number {
  let virtualSolReserves = pumpData.virtualSolReserves;
  let virtualTokenReserves = pumpData.virtualTokenReserves;
  const e = new BN(solIn);
  const a = new BN(virtualSolReserves).mul(new BN(virtualTokenReserves));
  const i = new BN(virtualSolReserves).add(e);
  const l = a.div(i).add(new BN(1));
  let tokensToBuy = new BN(virtualTokenReserves).sub(l);
  return tokensToBuy.toNumber();
}

export async function getPumpData(mint: PublicKey): Promise<PumpData> {
  console.log("- Getting pump data...");
  const mint_account = mint.toBuffer();
  const [bondingCurve] = PublicKey.findProgramAddressSync(
    [Buffer.from("bonding-curve"), mint_account],
    PUMP_FUN_PROGRAM
  );
  const [associatedBondingCurve] = PublicKey.findProgramAddressSync(
    [bondingCurve.toBuffer(), spl.TOKEN_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    spl.ASSOCIATED_TOKEN_PROGRAM_ID
  );
  const PUMP_CURVE_STATE_OFFSETS = {
    VIRTUAL_TOKEN_RESERVES: 0x08,
    VIRTUAL_SOL_RESERVES: 0x10,
  };

  const response = await connection.getAccountInfo(bondingCurve);
  if (response === null) 
    throw new Error("curve account not found");
  const virtualTokenReserves = readBigUintLE(
    response.data,
    PUMP_CURVE_STATE_OFFSETS.VIRTUAL_TOKEN_RESERVES,
    8
  );
  const virtualSolReserves = readBigUintLE(
    response.data,
    PUMP_CURVE_STATE_OFFSETS.VIRTUAL_SOL_RESERVES,
    8
  );

  return {
    bondingCurve,
    associatedBondingCurve,
    virtualSolReserves,
    virtualTokenReserves,
  };
}

function getBuyInstruction(buyParam: BuyInsParam): TransactionInstruction[] {
  const {
    mint,
    keypair,
    bondingCurve,
    associatedBondingCurve,
    maxSol,
    splOut,
  } = buyParam;
  const tokenATA = spl.getAssociatedTokenAddressSync(
    mint,
    keypair.publicKey,
    true
  );

  const createATAInstruction =
    spl.createAssociatedTokenAccountIdempotentInstruction(
      keypair.publicKey,
      tokenATA,
      keypair.publicKey,
      mint
    );
  const buyKeys = [
    { pubkey: GLOBAL, isSigner: false, isWritable: false },
    { pubkey: PUMP_FEE_RECIPIENT, isSigner: false, isWritable: true },
    { pubkey: mint, isSigner: false, isWritable: false },
    { pubkey: bondingCurve, isSigner: false, isWritable: true },
    {
      pubkey: associatedBondingCurve,
      isSigner: false,
      isWritable: true,
    },
    { pubkey: tokenATA, isSigner: false, isWritable: true },
    { pubkey: keypair.publicKey, isSigner: false, isWritable: true },
    { pubkey: SYSTEM_PROGRAM_ID, isSigner: false, isWritable: false },
    {
      pubkey: spl.TOKEN_PROGRAM_ID,
      isSigner: false,
      isWritable: false,
    },
    { pubkey: RENT, isSigner: false, isWritable: false },
    { pubkey: EVENT_AUTHORITY, isSigner: false, isWritable: false },
    { pubkey: PUMP_FUN_PROGRAM, isSigner: false, isWritable: false },
  ];

  const buyData = Buffer.concat([
    bufferFromUInt64("16927863322537952870"),
    bufferFromUInt64(splOut),
    bufferFromUInt64(maxSol),
  ]);

  const buyInstruction = new TransactionInstruction({
    keys: buyKeys,
    programId: PUMP_FUN_PROGRAM,
    data: buyData,
  });

  return [createATAInstruction, buyInstruction];
}

function getSellInstruction(
  sellParam: SellInsParam,
  closeAta: boolean = false
): TransactionInstruction[] {
  const { mint, keypair, bondingCurve, associatedBondingCurve, splIn } =
    sellParam;
  const tokenATA = spl.getAssociatedTokenAddressSync(
    mint,
    keypair.publicKey,
    true
  );

  const sellKeys = [
    { pubkey: GLOBAL, isSigner: false, isWritable: false },
    { pubkey: PUMP_FEE_RECIPIENT, isSigner: false, isWritable: true },
    { pubkey: mint, isSigner: false, isWritable: false },
    { pubkey: bondingCurve, isSigner: false, isWritable: true },
    {
      pubkey: associatedBondingCurve,
      isSigner: false,
      isWritable: true,
    },
    { pubkey: tokenATA, isSigner: false, isWritable: true },
    { pubkey: keypair.publicKey, isSigner: false, isWritable: true },
    { pubkey: SYSTEM_PROGRAM_ID, isSigner: false, isWritable: false },
    {
      pubkey: spl.ASSOCIATED_TOKEN_PROGRAM_ID,
      isSigner: false,
      isWritable: false,
    },
    {
      pubkey: spl.TOKEN_PROGRAM_ID,
      isSigner: false,
      isWritable: false,
    },
    { pubkey: EVENT_AUTHORITY, isSigner: false, isWritable: false },
    { pubkey: PUMP_FUN_PROGRAM, isSigner: false, isWritable: false },
  ];

  const sellData = Buffer.concat([
    bufferFromUInt64("12502976635542562355"),
    bufferFromUInt64(splIn),
    bufferFromUInt64(0),
  ]);

  const sellInstruction = new TransactionInstruction({
    keys: sellKeys,
    programId: PUMP_FUN_PROGRAM,
    data: sellData,
  });

  const closeIns = spl.createCloseAccountInstruction(
    tokenATA,
    keypair.publicKey,
    keypair.publicKey
  );

  const result = [sellInstruction];
  if (closeAta) result.push(closeIns);
  return result;
}

export const bumpToken = async (
  keypair: Keypair,
  mint: PublicKey,
  pumpData: PumpData,
  amount: number
) => {
  console.log(`- Starting bump https://solscan.io/token/${mint}...`);
  const SLIPPAGE = 10; // 0.1% slippage is reasonable for this use case.
  const buyAmount = amount * LAMPORTS_PER_SOL;
  const splOut = getTokenAmount(pumpData, buyAmount);
  console.log(`- Buy amount: ${amount}, ${splOut}`);

  // const modifyComputeUnits = ComputeBudgetProgram.setComputeUnitPrice({
  //   microLamports: 255000,
  // });
  // const addPriorityFee = ComputeBudgetProgram.setComputeUnitLimit({
  //   units: 130000,
  // });
  const maxSol = Math.floor(buyAmount * (1 + SLIPPAGE / 100));
  const buyParam: BuyInsParam = {
    mint,
    keypair,
    bondingCurve: pumpData.bondingCurve,
    associatedBondingCurve: pumpData.associatedBondingCurve,
    maxSol,
    splOut,
  };
  const buyIns: TransactionInstruction[] = getBuyInstruction(buyParam);
  const sellParam: SellInsParam = {
    mint,
    keypair,
    bondingCurve: pumpData.bondingCurve,
    associatedBondingCurve: pumpData.associatedBondingCurve,
    splIn: splOut,
  };
  const sellIns: TransactionInstruction[] = getSellInstruction(sellParam);
  const tipIns = SystemProgram.transfer({
    fromPubkey: keypair.publicKey,
    toPubkey: getJitoTipAccount(),
    lamports: FEE.Jito,
  });
  const instructions = [
    ...buyIns,
    ...sellIns,
    tipIns,
  ];
  
  // const { blockhash } = await connection.getLatestBlockhash();
  const isSucceed = await sendBundle(instructions, keypair);
  if(isSucceed)
    console.log(`- Success `);
    
  // const signature = await sendAndConfirmTransaction(connection, txn, [keypair]);
};
