const User = require('../models/User');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, city, address } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (city !== undefined) user.city = city;
  if (address !== undefined) user.address = address;

  if (req.file) {
    user.avatar = `/uploads/${req.file.filename}`;
  }

  await user.save();
  return sendResponse(res, 200, 'Profile updated successfully.', { user });
});

exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file.');
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: `/uploads/${req.file.filename}` },
    { new: true }
  );
  return sendResponse(res, 200, 'Avatar updated.', { user, avatar: user.avatar });
});
