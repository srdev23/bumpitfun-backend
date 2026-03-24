import { Metaplex } from "@metaplex-foundation/js";
import { PublicKey } from "@solana/web3.js";
import { connection } from "../../config";

export type MetaPlexParams = {
  name: string;
  symbol: string;
  description: string | undefined;
  image: string | undefined;
  decimal: number | undefined;
  supply: number | undefined;
  freezeAuth: boolean | undefined;
  mintAuth: boolean | undefined;
  replies: { username: string, user: string, text: string }[] | undefined;
};

const metaPlex = new Metaplex(connection);

export const _TOKEN = {
  getInfo: async (ca: string): Promise<MetaPlexParams> => {
    try {
      const metadata = await metaPlex
        .nfts()
        .findByMint({ mintAddress: new PublicKey(ca) });
        const name = metadata.name;
      const symbol = metadata.symbol;
      const description = metadata.json?.description;
      const image = metadata.json?.image;
      const decimal = metadata.mint.decimals;
      const supply = Number(metadata.mint.supply.basisPoints) / 10 ** decimal;
      const freezeAuth =
        metadata.mint.freezeAuthorityAddress === null ? true : false;
      const mintAuth =
        metadata.mint.mintAuthorityAddress === null ? true : false;
      const replies = await getPumpfunReplies(ca);

      return {
        name,
        symbol,
        description,
        image,
        decimal,
        supply,
        freezeAuth,
        mintAuth,
        replies,
      };
    } catch (error) {
      console.error(error);
      return {
        name: "",
        symbol: "",
        description: "",
        image: "",
        decimal: 0,
        supply: 0,
        freezeAuth: false,
        mintAuth: false,
        replies: [],
      };
    }
  },

  addComment: async () => {},
};

async function getPumpfunReplies(mint: string): Promise<{ username: string, user: string, text: string }[]>{
  try{
    const PUMPFUN_CHAT = 'https://frontend-api.pump.fun/replies';
    const url = PUMPFUN_CHAT + `/${mint}?limit=5&offset=0`;

    const res = await fetch(url);

    if (!res.ok) {
      return [];
    } else {
      const data = await res.json();
      const result = data.map((item: any) => ({
          username: item.username,
          user: item.user,
          text: item.text,
        
      }));
      return result;
    }
  }catch(e){
    console.error("🚀 ~ getPumpfunReplies ~ e", e)
    return [];
  }
}