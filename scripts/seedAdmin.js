require('dotenv').config();

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { connectDatabase, disconnectDatabase } = require('../config/database');

async function seedAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be configured.');
  }

  if (ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters and no more than 72 UTF-8 bytes.');
  }

  await connectDatabase();
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existingUser = await User.findOne({ email });

  if (existingUser && existingUser.role !== 'admin') {
    throw new Error('The configured admin email is already used by a participant account.');
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  if (existingUser) {
    existingUser.fullName = ADMIN_NAME.trim();
    existingUser.passwordHash = passwordHash;
    await existingUser.save();
    console.log(`Updated admin account: ${email}`);
  } else {
    await User.create({
      fullName: ADMIN_NAME.trim(),
      email,
      passwordHash,
      role: 'admin',
    });
    console.log(`Created admin account: ${email}`);
  }
}

seedAdmin()
  .catch((error) => {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
