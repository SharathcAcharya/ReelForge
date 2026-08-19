const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: '.env.local' });

async function checkDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");

  const db = mongoose.connection.useDb('test'); // Might be default db
  const reels = await mongoose.connection.collection('reels').find().sort({createdAt: -1}).limit(5).toArray();
  const videos = await mongoose.connection.collection('videos').find().sort({createdAt: -1}).limit(5).toArray();

  console.log("RECENT REELS:");
  console.log(reels);
  console.log("RECENT VIDEOS:");
  console.log(videos);

  mongoose.disconnect();
}

checkDB();
