const mongoose = require('mongoose');

const watchlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true },
  },
  { timestamps: true }
);

watchlistSchema.index({ user: 1, requirement: 1 }, { unique: true });

module.exports = mongoose.model('Watchlist', watchlistSchema);
