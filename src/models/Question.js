const mongoose = require('mongoose');
const { TIERS } = require('../services/relationship');

const questionSchema = new mongoose.Schema(
  {
    questionId: { type: Number, required: true, unique: true },
    text: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    tier: { type: String, enum: TIERS, required: true, index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
