import { Router } from 'express';
import mongoose from 'mongoose';
import { login, me, register } from '../controllers/authController.js';
import {
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  updateApplication,
  updateApplicationStatus,
} from '../controllers/applicationController.js';
import { getDashboard } from '../controllers/dashboardController.js';
import {
  createInterview,
  deleteInterview,
  getInterview,
  listInterviews,
  updateInterview,
} from '../controllers/interviewController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import {
  applicationQueryRules,
  applicationRules,
  applicationStatusRules,
  interviewQueryRules,
  interviewRules,
  loginRules,
  registerRules,
  validate,
} from '../middleware/validate.js';

const router = Router();

router.get('/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    db: connected ? 'connected' : 'disconnected',
  });
});

router.post('/auth/register', authLimiter, registerRules, validate, register);
router.post('/auth/login', authLimiter, loginRules, validate, login);
router.get('/auth/me', requireAuth, me);

router.get('/dashboard', requireAuth, getDashboard);

router.get('/applications', requireAuth, applicationQueryRules, validate, listApplications);
router.post('/applications', requireAuth, applicationRules, validate, createApplication);
router.get('/applications/:id', requireAuth, getApplication);
router.put('/applications/:id', requireAuth, applicationRules, validate, updateApplication);
router.patch('/applications/:id/status', requireAuth, applicationStatusRules, validate, updateApplicationStatus);
router.delete('/applications/:id', requireAuth, deleteApplication);

router.get('/interviews', requireAuth, interviewQueryRules, validate, listInterviews);
router.post('/interviews', requireAuth, interviewRules, validate, createInterview);
router.get('/interviews/:id', requireAuth, getInterview);
router.put('/interviews/:id', requireAuth, interviewRules, validate, updateInterview);
router.delete('/interviews/:id', requireAuth, deleteInterview);

export default router;
