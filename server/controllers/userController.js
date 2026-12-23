import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (req.body.name !== undefined) {
    user.name = req.body.name.trim();
  }
  if (req.body.roleTitle !== undefined) {
    user.roleTitle = req.body.roleTitle.trim();
  }
  if (req.body.bio !== undefined) {
    user.bio = req.body.bio.trim();
  }

  if (req.body.preferences && typeof req.body.preferences === 'object') {
    const allowedPrefs = ['theme', 'focusDuration', 'shortBreakDuration', 'longBreakDuration', 'dailyGoalMinutes'];
    user.preferences = user.preferences || {};
    for (const key of allowedPrefs) {
      if (req.body.preferences[key] !== undefined) {
        user.preferences[key] = req.body.preferences[key];
      }
    }
    user.markModified('preferences');
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: user.toJSON() },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw new ApiError(404, 'User not found.');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from your current password.');
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.',
  });
});
