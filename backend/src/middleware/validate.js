import { body, query, validationResult } from 'express-validator';
import {
  APPLICATION_SORTS,
  INTERVIEW_MODES,
  INTERVIEW_OUTCOMES,
  INTERVIEW_ROUNDS,
  INTERVIEW_STATUSES,
  JOB_TYPES,
  SOURCES,
  STATUSES,
  WORK_MODES,
} from '../constants.js';

export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  return res.status(400).json({
    message: 'Validation failed',
    errors: result.array().map((error) => ({
      field: error.path,
      message: error.msg,
    })),
  });
}

const optionalText = (field, max) =>
  body(field).optional({ values: 'falsy' }).trim().isLength({ max }).withMessage(`${field} is too long`);

const salary = (field) =>
  body(field)
    .optional({ nullable: true })
    .custom((value) => {
      if (value === '' || value === null) return true;
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0 || number > 100000000) {
        throw new Error('Enter a salary between 0 and 100000000');
      }
      return true;
    });

export const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }).withMessage('Name is too long'),
  body('email').trim().isEmail().withMessage('Enter a valid email').isLength({ max: 254 }),
  body('password')
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be 8 to 72 characters'),
];

export const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export const applicationRules = [
  body('company').trim().notEmpty().withMessage('Company is required').isLength({ max: 120 }),
  body('role').trim().notEmpty().withMessage('Role is required').isLength({ max: 120 }),
  optionalText('location', 120),
  body('jobType').optional({ values: 'falsy' }).isIn(JOB_TYPES).withMessage('Invalid job type'),
  body('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('Invalid status'),
  body('workMode').optional({ values: 'falsy' }).isIn(WORK_MODES).withMessage('Invalid work mode'),
  body('source').optional({ values: 'falsy' }).isIn(SOURCES).withMessage('Invalid source'),
  salary('salaryMin'),
  salary('salaryMax'),
  body('jobUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Job URL must start with http:// or https://'),
  optionalText('notes', 5000),
  body('appliedDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Applied date must be a valid date'),
];

export const applicationStatusRules = [
  body('status').isIn(STATUSES).withMessage('Invalid status'),
];

export const applicationQueryRules = [
  query('search').optional({ values: 'falsy' }).isLength({ max: 120 }),
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('Invalid status'),
  query('jobType').optional({ values: 'falsy' }).isIn(JOB_TYPES).withMessage('Invalid job type'),
  query('sort')
    .optional({ values: 'falsy' })
    .isIn(Object.keys(APPLICATION_SORTS))
    .withMessage('Invalid sort'),
  query('order').optional({ values: 'falsy' }).isIn(['asc', 'desc']).withMessage('Invalid order'),
  query('page').optional({ values: 'falsy' }).isInt({ min: 1, max: 10000 }).withMessage('Invalid page'),
  query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 50 }).withMessage('Limit must be 1 to 50'),
];

export const interviewRules = [
  body('applicationId').optional().isMongoId().withMessage('Invalid application'),
  body('round').isIn(INTERVIEW_ROUNDS).withMessage('Invalid interview round'),
  body('mode').optional({ values: 'falsy' }).isIn(INTERVIEW_MODES).withMessage('Invalid interview mode'),
  body('status').optional({ values: 'falsy' }).isIn(INTERVIEW_STATUSES).withMessage('Invalid interview status'),
  body('outcome').optional({ values: 'falsy' }).isIn(INTERVIEW_OUTCOMES).withMessage('Invalid outcome'),
  body('scheduledAt').isISO8601().withMessage('Schedule date is required'),
  optionalText('interviewer', 120),
  optionalText('locationOrLink', 300),
  optionalText('feedback', 5000),
];

export const interviewQueryRules = [
  query('applicationId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid application'),
  query('status').optional({ values: 'falsy' }).isIn(INTERVIEW_STATUSES).withMessage('Invalid interview status'),
  query('upcoming').optional({ values: 'falsy' }).isIn(['true', 'false']),
];
