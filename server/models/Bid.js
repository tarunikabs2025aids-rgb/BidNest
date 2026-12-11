const mongoose = require('mongoose');

const bidHistorySchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true },
    deliveryDays: { type: Number, required: true },
    message: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const lineItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true, trim: true },
    cost: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const bidSchema = new mongoose.Schema(
  {
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    aliasLabel: { type: String, default: 'Provider #1' },
    amount: { type: Number, required: true, min: 1 },
    deliveryDays: { type: Number, required: true, min: 1 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    lineItems: [lineItemSchema],
    warranty: { type: String, trim: true, default: '' },
    attachments: [{ type: String }],
    status: {
      type: String,
      enum: ['active', 'shortlisted', 'awarded', 'not_selected', 'withdrawn'],
      default: 'active',
    },
    history: [bidHistorySchema],
  },
  { timestamps: true }
);

bidSchema.index({ requirement: 1, provider: 1 }, { unique: true });
bidSchema.index({ requirement: 1, amount: 1 });

module.exports = mongoose.model('Bid', bidSchema);
