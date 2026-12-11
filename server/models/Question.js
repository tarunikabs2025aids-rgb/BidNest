const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true },
    askedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    question: { type: String, required: true, trim: true, maxlength: 1000 },
    answer: { type: String, trim: true, maxlength: 1500, default: '' },
    answeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    answeredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

questionSchema.index({ requirement: 1, createdAt: -1 });

module.exports = mongoose.model('Question', questionSchema);
