import { APPLICATION_SORTS } from '../constants.js';
import { AppError } from '../errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { Application } from '../models/Application.js';
import { Interview } from '../models/Interview.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseSalary(value) {
  if (value === undefined || value === null || value === '') return null;
  return Number(value);
}

function toApplication(body, { keepExistingDate = false, existingDate } = {}) {
  const salaryMin = parseSalary(body.salaryMin);
  const salaryMax = parseSalary(body.salaryMax);
  if (salaryMin != null && salaryMax != null && salaryMin > salaryMax) {
    throw new AppError(400, 'Minimum salary cannot be greater than maximum salary');
  }

  let appliedDate = existingDate;
  if (body.appliedDate) {
    appliedDate = new Date(body.appliedDate);
    if (Number.isNaN(appliedDate.getTime())) {
      throw new AppError(400, 'Applied date must be a valid date');
    }
  } else if (!keepExistingDate) {
    appliedDate = new Date();
  }

  return {
    company: body.company.trim(),
    role: body.role.trim(),
    location: (body.location || '').trim(),
    jobType: body.jobType || 'full-time',
    status: body.status || 'applied',
    workMode: body.workMode || 'remote',
    source: body.source || 'other',
    salaryMin,
    salaryMax,
    jobUrl: (body.jobUrl || '').trim(),
    notes: (body.notes || '').trim(),
    appliedDate,
  };
}

async function ownedApplication(id, userId) {
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) throw new AppError(404, 'Application not found');
  return application;
}

export const listApplications = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.jobType) filter.jobType = req.query.jobType;
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }, { location: pattern }, { notes: pattern }];
  }

  const sortField = APPLICATION_SORTS[req.query.sort] || 'createdAt';
  const direction = req.query.order === 'asc' ? 1 : -1;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort({ [sortField]: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total });
});

export const getApplication = asyncHandler(async (req, res) => {
  const application = await ownedApplication(req.params.id, req.user.id);
  res.json({ application });
});

export const createApplication = asyncHandler(async (req, res) => {
  const application = await Application.create({
    ...toApplication(req.body),
    user: req.user.id,
  });
  res.status(201).json({ application });
});

export const updateApplication = asyncHandler(async (req, res) => {
  const existing = await ownedApplication(req.params.id, req.user.id);
  existing.set(toApplication(req.body, { keepExistingDate: true, existingDate: existing.appliedDate }));
  await existing.save();
  res.json({ application: existing });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const existing = await ownedApplication(req.params.id, req.user.id);
  existing.status = req.body.status;
  await existing.save();
  res.json({ application: existing });
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const existing = await ownedApplication(req.params.id, req.user.id);
  await Interview.deleteMany({ application: existing._id, user: req.user.id });
  await existing.deleteOne();
  res.status(204).send();
});
