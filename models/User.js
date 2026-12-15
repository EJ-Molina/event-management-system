const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required.'],
    trim: true,
    minlength: [2, 'Full name must be at least 2 characters.'],
    maxlength: [100, 'Full name cannot exceed 100 characters.'],
  },
  email: {
    type: String,
    required: [true, 'Email is required.'],
    lowercase: true,
    trim: true,
    unique: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
  },
  passwordHash: {
    type: String,
    required: [true, 'Password hash is required.'],
  },
  role: {
    type: String,
    enum: ['admin', 'participant'],
    default: 'participant',
    required: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
