import dbConnect from "./lib/mongodb";
import mongoose from "mongoose";

async function checkDB() {
  await dbConnect();
  console.log("Connected to MongoDB");

  const reels = await mongoose.connection.collection('reels').find().sort({createdAt: -1}).limit(5).toArray();
  const videos = await mongoose.connection.collection('videos').find().sort({createdAt: -1}).limit(5).toArray();

  console.log("RECENT REELS:");
  console.log(JSON.stringify(reels, null, 2));
  console.log("RECENT VIDEOS:");
  console.log(JSON.stringify(videos, null, 2));

  mongoose.disconnect();
}

checkDB();
