import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function resetCredits() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required");

  await mongoose.connect(uri);
  try {
    const result = await mongoose.connection.collection("users").updateMany(
      {},
      { $set: { credits: 10, reelsGenerated: 0, plan: "PRO" } }
    );
    console.log("Reset complete. Updated", result.modifiedCount, "users.");
  } finally {
    await mongoose.disconnect();
  }
}

resetCredits().catch((error) => {
  console.error("Database reset failed:", error instanceof Error ? error.message : "unknown");
  process.exitCode = 1;
});
