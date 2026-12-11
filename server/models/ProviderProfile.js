const mongoose = require('mongoose');

const providerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true, maxlength: 140 },
    bio: { type: String, trim: true, maxlength: 1500, default: '' },
    skills: [{ type: String, trim: true }],
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    serviceAreas: [{ type: String, trim: true }],
    yearsOfExperience: { type: Number, min: 0, max: 70, default: 1 },
    portfolioImages: [{ type: String }],
    certifications: [{ type: String, trim: true }],
    isAvailable: { type: Boolean, default: true },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    verificationNote: { type: String, default: '' },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    completedJobs: { type: Number, default: 0, min: 0 },
    totalEarnings: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

providerProfileSchema.index({ verificationStatus: 1, isAvailable: 1 });
providerProfileSchema.index({ categories: 1 });
providerProfileSchema.index({ serviceAreas: 1 });

module.exports = mongoose.model('ProviderProfile', providerProfileSchema);
