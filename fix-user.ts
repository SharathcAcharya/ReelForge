import dbConnect from './lib/mongodb';
import { User } from './models/User';

async function fixUser() {
  await dbConnect();
  
  await User.updateMany({}, {
    $set: { plan: 'PRO', credits: 100, reelsGenerated: 0 }
  });
  
  console.log('Upgraded all users to PRO and reset credits to 100');
  process.exit(0);
}
fixUser();
