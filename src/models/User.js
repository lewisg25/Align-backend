const mongoose = require('mongoose');
const { TIERS } = require('../services/relationship');

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, default: '', trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: { type: String, default: '' },

    partnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    partnerName: { type: String, default: '', trim: true, maxlength: 80 },
    yearsMarried: { type: Number, min: 0, default: 0 },
    relationshipTier: { type: String, enum: TIERS, default: 'other' },
    isPremium: { type: Boolean, default: false },

    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastCheckInDate: { type: Date, default: null },

    reminderEnabled: { type: Boolean, default: false },
    reminderTime: { type: String, default: '09:00' },
    timezone: { type: String, default: 'America/New_York' }
  },
  { timestamps: true }
);

userSchema.virtual('fullName').get(function fullName() {
  return [this.firstName, this.lastName].filter(Boolean).join(' ');
});

module.exports = mongoose.model('User', userSchema);
