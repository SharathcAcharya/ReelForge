const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('Missing MONGODB_URI in environment (.env.local).');
  process.exit(1);
}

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
