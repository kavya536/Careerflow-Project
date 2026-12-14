import bcrypt from 'bcryptjs';
import { AppError } from '../errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';

const DUMMY_HASH = bcrypt.hashSync('careerflow-dummy-password', 10);

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req, res) => {
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const password = await bcrypt.hash(req.body.password, 10);
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select('+password');
  const hash = user?.password || DUMMY_HASH;
  const matches = await bcrypt.compare(req.body.password, hash);
  if (!user || !matches) {
    throw new AppError(401, 'Invalid email or password');
  }
  res.json({ token: signToken(user._id), user: publicUser(user) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});
