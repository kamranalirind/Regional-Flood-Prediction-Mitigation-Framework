// Changes the role of a registered user.
// Usage: npm run set-role -- user@example.com admin        (roles: admin | researcher | viewer)
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const [email, role] = process.argv.slice(2);
const ROLES = ['admin', 'researcher', 'viewer'];
if (!email || !ROLES.includes(role)) {
  console.error('Usage: npm run set-role -- <email> <admin|researcher|viewer>');
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const res = await User.updateOne({ email: email.toLowerCase() }, { role });
    console.log(
      res.matchedCount
        ? `Role of ${email} is now "${role}". Log out and log in again in the web app.`
        : `No registered user found with e-mail ${email}`
    );
  } catch (e) {
    console.error('Failed:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
