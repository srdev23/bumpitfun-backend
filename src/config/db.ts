import mongoose from "mongoose";
import { MONGO_URI } from "../../config";

export function dbConnect() {
  mongoose
    .connect(MONGO_URI, {})
    .then(() => console.log("🆗 MongoDB is Connected..."))
    .catch((error) => {
      console.log("🚫 MongoDB is NOT connected...");
      console.error(error);
    });
}
