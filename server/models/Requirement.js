const mongoose = require('mongoose');

const requirementSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategory: { type: String, trim: true, default: '' },
    budgetMin: { type: Number, required: true, min: 100 },
    budgetMax: { type: Number, required: true, min: 100 },
    city: { type: String, required: true, trim: true },
    preferredStartDate: { type: Date },
    durationHours: { type: Number, default: 24, min: 1 },
    auctionType: {
      type: String,
      enum: ['open', 'sealed'],
      default: 'open',
    },
    attachments: [{ type: String }],
    status: {
      type: String,
      enum: ['draft', 'open', 'closing_soon', 'closed', 'awarded', 'completed', 'cancelled', 'expired'],
      default: 'open',
    },
    startsAt: { type: Date, default: Date.now },
    endsAt: { type: Date, required: true },
    originalEndsAt: { type: Date },
    extensionsCount: { type: Number, default: 0 },
    lowestBidAmount: { type: Number, default: null },
    lowestBidProvider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    bidCount: { type: Number, default: 0 },
    awardedBid: { type: mongoose.Schema.Types.ObjectId, ref: 'Bid', default: null },
    awardedProvider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isFlagged: { type: Boolean, default: false },
    flagReason: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

requirementSchema.index({ status: 1, endsAt: 1 });
requirementSchema.index({ category: 1 });
requirementSchema.index({ city: 1 });
requirementSchema.index({ customer: 1 });
requirementSchema.index({ title: 'text', description: 'text' });

requirementSchema.virtual('timeLeft').get(function () {
  if (!this.endsAt) return 0;
  return Math.max(0, new Date(this.endsAt).getTime() - Date.now());
});

requirementSchema.virtual('lowestBid').get(function () {
  return this.lowestBidAmount;
});

module.exports = mongoose.model('Requirement', requirementSchema);
