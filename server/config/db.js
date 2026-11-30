import dns from "node:dns";
import mongoose from "mongoose";

dns.setDefaultResultOrder("ipv4first");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing. Make sure .env is inside the server/ folder.");
  }
  await mongoose.connect(uri, { family: 4 });
  console.log("MongoDB connected:", mongoose.connection.host);
}