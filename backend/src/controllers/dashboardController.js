import mongoose from 'mongoose';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { Application } from '../models/Application.js';
import { Interview } from '../models/Interview.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const now = new Date();

  const upcomingFilter = {
    user: req.user.id,
    status: 'scheduled',
    scheduledAt: { $gte: now },
  };

  const [byStatus, recent, upcoming, interviewCount, upcomingCount] = await Promise.all([
    Application.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({ user: req.user.id }).sort({ updatedAt: -1 }).limit(5),
    Interview.find(upcomingFilter)
      .sort({ scheduledAt: 1 })
      .limit(5)
      .populate('application', 'company role status'),
    Interview.countDocuments({ user: req.user.id }),
    Interview.countDocuments(upcomingFilter),
  ]);

  const counts = Object.fromEntries(byStatus.map((row) => [row._id, row.count]));
  const applications = byStatus.reduce((sum, row) => sum + row.count, 0);

  res.json({
    totals: {
      applications,
      interviews: interviewCount,
      offers: counts.offer || 0,
      upcomingInterviews: upcomingCount,
    },
    byStatus: counts,
    recent,
    upcoming,
  });
});
