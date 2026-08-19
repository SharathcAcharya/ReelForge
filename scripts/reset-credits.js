const mongoose = require('mongoose');
const uri = 'mongodb://tempgpt369_db_user:Iphone15pro@ac-qrdgmvm-shard-00-00.iyfpu26.mongodb.net:27017,ac-qrdgmvm-shard-00-01.iyfpu26.mongodb.net:27017,ac-qrdgmvm-shard-00-02.iyfpu26.mongodb.net:27017/reelforge?ssl=true&replicaSet=atlas-wjexhz-shard-0&authSource=admin&retryWrites=true&w=majority';

mongoose.connect(uri).then(async () => {
  const result = await mongoose.connection.db.collection('users').updateMany(
    {},
    { $set: { credits: 10, reelsGenerated: 0, plan: 'PRO' } }
  );
  console.log('Reset complete! Updated', result.modifiedCount, 'users to PRO with 10 credits.');
  process.exit(0);
}).catch(e => {
  console.error('DB Error:', e.message);
  process.exit(1);
});
