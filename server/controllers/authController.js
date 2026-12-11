const crypto = require('crypto');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Notification = require('../models/Notification');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/tokens');
const { logAudit } = require('../services/auditService');

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, city, address, businessName } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const safeRole = role === 'provider' ? 'provider' : 'customer';

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role: safeRole,
    phone: phone || '',
    city: city || 'Coimbatore',
    address: address || '',
  });

  let providerProfile = null;
  if (safeRole === 'provider') {
    providerProfile = await ProviderProfile.create({
      user: user._id,
      businessName: businessName || `${name} Services`,
      serviceAreas: [user.city || 'Coimbatore'],
      verificationStatus: 'pending',
    });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  user.refreshTokens.push(refreshToken);
  await user.save();

  res.cookie('bidnest_refresh', refreshToken, REFRESH_COOKIE_OPTIONS);

  await logAudit({
    actor: user._id,
    action: 'USER_REGISTERED',
    targetType: 'User',
    targetId: user._id,
    details: { role: safeRole, email: user.email },
    ip: req.ip,
  });

  return sendResponse(res, 201, 'Registration successful.', {
    user,
    providerProfile,
    accessToken,
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.isBlocked) {
    throw new ApiError(403, 'Your account has been suspended by an administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Keep up to 5 active refresh tokens
  user.refreshTokens = [...user.refreshTokens.slice(-4), refreshToken];
  await user.save();

  let providerProfile = null;
  if (user.role === 'provider') {
    providerProfile = await ProviderProfile.findOne({ user: user._id }).populate('categories', 'name slug icon');
  }

  const unreadNotifications = await Notification.countDocuments({
    user: user._id,
    isRead: false,
  });

  res.cookie('bidnest_refresh', refreshToken, REFRESH_COOKIE_OPTIONS);

  return sendResponse(res, 200, 'Login successful.', {
    user,
    providerProfile,
    unreadNotifications,
    accessToken,
  });
});

exports.refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.bidnest_refresh || req.body?.refreshToken;
  if (!token) {
    throw new ApiError(401, 'Refresh token missing.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.refreshTokens.includes(token)) {
    throw new ApiError(401, 'Refresh token revoked.');
  }
  if (user.isBlocked) {
    throw new ApiError(403, 'Your account is suspended.');
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  user.refreshTokens.push(newRefreshToken);
  await user.save();

  res.cookie('bidnest_refresh', newRefreshToken, REFRESH_COOKIE_OPTIONS);

  let providerProfile = null;
  if (user.role === 'provider') {
    providerProfile = await ProviderProfile.findOne({ user: user._id }).populate('categories', 'name slug icon');
  }

  return sendResponse(res, 200, 'Token refreshed.', {
    user,
    providerProfile,
    accessToken: newAccessToken,
  });
});

exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.bidnest_refresh;
  if (token) {
    try {
      const decoded = verifyRefreshToken(token);
      const user = await User.findById(decoded.id);
      if (user) {
        user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
        await user.save();
      }
    } catch {
      // ignore invalid token on logout
    }
  }
  res.clearCookie('bidnest_refresh', REFRESH_COOKIE_OPTIONS);
  return sendResponse(res, 200, 'Logged out successfully.', null);
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Still return 200 to prevent account enumeration, with simulated note
    return sendResponse(
      res,
      200,
      'If an account exists with this email, a reset token has been generated.',
      { simulated: true }
    );
  }

  const resetToken = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6-char readable code
  user.resetPasswordToken = resetToken;
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  console.log(
    `[SIMULATED EMAIL] Password Reset for ${user.email}: Use token "${resetToken}" (valid for 30 mins)`
  );

  return sendResponse(
    res,
    200,
    'Password reset token generated (simulated email).',
    { simulatedToken: resetToken, email: user.email }
  );
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { email, token, newPassword } = req.body;
  const user = await User.findOne({
    email: email.toLowerCase(),
    resetPasswordToken: token.toUpperCase(),
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token.');
  }

  user.password = newPassword;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  user.refreshTokens = [];
  await user.save();

  return sendResponse(res, 200, 'Password reset successfully. You can now log in.', null);
});

exports.getMe = asyncHandler(async (req, res) => {
  let providerProfile = null;
  if (req.user.role === 'provider') {
    providerProfile = await ProviderProfile.findOne({ user: req.user._id }).populate(
      'categories',
      'name slug icon'
    );
  }
  const unreadNotifications = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  return sendResponse(res, 200, 'Current user fetched.', {
    user: req.user,
    providerProfile,
    unreadNotifications,
  });
});
