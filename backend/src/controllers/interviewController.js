import { AppError } from '../errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { Application } from '../models/Application.js';
import { Interview } from '../models/Interview.js';

function toInterview(body, applicationId) {
  const scheduledAt = new Date(body.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new AppError(400, 'Schedule date must be a valid date');
  }
  return {
    application: applicationId,
    round: body.round,
    mode: body.mode || 'video',
    status: body.status || 'scheduled',
    outcome: body.outcome || 'pending',
    scheduledAt,
    interviewer: (body.interviewer || '').trim(),
    locationOrLink: (body.locationOrLink || '').trim(),
    feedback: (body.feedback || '').trim(),
  };
}

async function ownedApplication(id, userId) {
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) throw new AppError(404, 'Application not found');
  return application;
}

export const listInterviews = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.applicationId) {
    await ownedApplication(req.query.applicationId, req.user.id);
    filter.application = req.query.applicationId;
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.upcoming === 'true') {
    filter.status = 'scheduled';
    filter.scheduledAt = { $gte: new Date() };
  }

  const interviews = await Interview.find(filter)
    .sort({ scheduledAt: 1 })
    .populate('application', 'company role status');
  res.json({ interviews });
});

export const getInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findOne({ _id: req.params.id, user: req.user.id }).populate(
    'application',
    'company role status',
  );
  if (!interview) throw new AppError(404, 'Interview not found');
  res.json({ interview });
});

export const createInterview = asyncHandler(async (req, res) => {
  if (!req.body.applicationId) {
    throw new AppError(400, 'Application is required', [
      { field: 'applicationId', message: 'Application is required' },
    ]);
  }
  await ownedApplication(req.body.applicationId, req.user.id);
  const interview = await Interview.create({
    ...toInterview(req.body, req.body.applicationId),
    user: req.user.id,
  });
  await interview.populate('application', 'company role status');
  res.status(201).json({ interview });
});

export const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findOne({ _id: req.params.id, user: req.user.id });
  if (!interview) throw new AppError(404, 'Interview not found');

  const applicationId = req.body.applicationId || String(interview.application);
  await ownedApplication(applicationId, req.user.id);
  interview.set(toInterview(req.body, applicationId));
  await interview.save();
  await interview.populate('application', 'company role status');
  res.json({ interview });
});

export const deleteInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findOne({ _id: req.params.id, user: req.user.id });
  if (!interview) throw new AppError(404, 'Interview not found');
  await interview.deleteOne();
  res.status(204).send();
});
