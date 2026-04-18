// models/RefreshToken.js
const mongoose = require('mongoose');

const refreshTokenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  createdByIp: String,
  revokedAt: Date,
  revokedByIp: String,
  replacedByToken: String,
  isRevoked: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

refreshTokenSchema.methods.isExpired = function() {
  return Date.now() >= this.expiresAt;
};

refreshTokenSchema.methods.isActive = function() {
  return !this.isRevoked && !this.isExpired();
};

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);

