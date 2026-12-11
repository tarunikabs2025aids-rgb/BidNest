const mongoose = require('mongoose');
const ProviderProfile = require('../models/ProviderProfile');
const Review = require('../models/Review');
const User = require('../models/User');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');

exports.listProviders = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    city,
    verifiedOnly,
    availableOnly,
    minRating,
    sort = 'rating',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  if (verifiedOnly === 'true') filter.verificationStatus = 'verified';
  if (availableOnly === 'true') filter.isAvailable = true;
  if (category && mongoose.Types.ObjectId.isValid(category)) {
    filter.categories = category;
  }
  if (city) {
    filter.serviceAreas = { $regex: new RegExp(city, 'i') };
  }
  if (minRating) {
    filter.ratingAvg = { $gte: Number(minRating) };
  }
  if (search) {
    filter.$or = [
      { businessName: { $regex: search, $options: 'i' } },
      { bio: { $regex: search, $options: 'i' } },
      { skills: { $regex: search, $options: 'i' } },
    ];
  }

  // Exclude blocked users
  const blockedUsers = await User.find({ isBlocked: true }).select('_id');
  if (blockedUsers.length > 0) {
    filter.user = { $nin: blockedUsers.map((u) => u._id) };
  }

  let sortObj = { ratingAvg: -1, completedJobs: -1 };
  if (sort === 'experience') sortObj = { yearsOfExperience: -1 };
  else if (sort === 'jobs') sortObj = { completedJobs: -1 };
  else if (sort === 'newest') sortObj = { createdAt: -1 };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [providers, total] = await Promise.all([
    ProviderProfile.find(filter)
      .populate('user', 'name email city avatar phone')
      .populate('categories', 'name slug icon')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    ProviderProfile.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Providers fetched.', providers, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

exports.getProviderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid provider ID.');
  }

  let profile = await ProviderProfile.findById(id)
    .populate('user', 'name email city avatar phone createdAt')
    .populate('categories', 'name slug icon');

  if (!profile) {
    profile = await ProviderProfile.findOne({ user: id })
      .populate('user', 'name email city avatar phone createdAt')
      .populate('categories', 'name slug icon');
  }

  if (!profile) {
    throw new ApiError(404, 'Provider profile not found.');
  }

  const reviews = await Review.find({ reviewee: profile.user._id })
    .populate('reviewer', 'name avatar city')
    .populate('requirement', 'title')
    .sort({ createdAt: -1 })
    .limit(20);

  return sendResponse(res, 200, 'Provider details fetched.', {
    profile,
    reviews,
  });
});

exports.getMyProviderProfile = asyncHandler(async (req, res) => {
  let profile = await ProviderProfile.findOne({ user: req.user._id }).populate(
    'categories',
    'name slug icon'
  );
  if (!profile) {
    profile = await ProviderProfile.create({
      user: req.user._id,
      businessName: `${req.user.name} Services`,
      serviceAreas: [req.user.city || 'Coimbatore'],
    });
  }
  return sendResponse(res, 200, 'Provider profile fetched.', { profile });
});

exports.updateMyProviderProfile = asyncHandler(async (req, res) => {
  const {
    businessName,
    bio,
    skills,
    categories,
    serviceAreas,
    yearsOfExperience,
    certifications,
    isAvailable,
    portfolioImages,
  } = req.body;

  let profile = await ProviderProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new ProviderProfile({ user: req.user._id, businessName: `${req.user.name} Services` });
  }

  if (businessName !== undefined) profile.businessName = businessName;
  if (bio !== undefined) profile.bio = bio;
  if (skills !== undefined) profile.skills = Array.isArray(skills) ? skills : [];
  if (categories !== undefined) profile.categories = Array.isArray(categories) ? categories : [];
  if (serviceAreas !== undefined) profile.serviceAreas = Array.isArray(serviceAreas) ? serviceAreas : [];
  if (yearsOfExperience !== undefined) profile.yearsOfExperience = Number(yearsOfExperience);
  if (certifications !== undefined) {
    profile.certifications = Array.isArray(certifications) ? certifications : [];
  }
  if (isAvailable !== undefined) profile.isAvailable = Boolean(isAvailable);
  if (portfolioImages !== undefined) {
    profile.portfolioImages = Array.isArray(portfolioImages) ? portfolioImages : [];
  }

  await profile.save();
  await profile.populate('categories', 'name slug icon');

  return sendResponse(res, 200, 'Provider profile updated.', { profile });
});

exports.uploadPortfolioImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'Please upload at least one image.');
  }

  const profile = await ProviderProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, 'Provider profile not found.');

  const newUrls = req.files.map((f) => `/uploads/${f.filename}`);
  profile.portfolioImages = [...profile.portfolioImages, ...newUrls].slice(0, 12);
  await profile.save();

  return sendResponse(res, 200, 'Portfolio images uploaded.', {
    portfolioImages: profile.portfolioImages,
  });
});
