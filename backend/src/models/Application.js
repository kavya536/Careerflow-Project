import mongoose from 'mongoose';
import { JOB_TYPES, SOURCES, STATUSES, WORK_MODES } from '../constants.js';

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    jobType: { type: String, enum: JOB_TYPES, default: 'full-time' },
    status: { type: String, enum: STATUSES, default: 'applied', index: true },
    workMode: { type: String, enum: WORK_MODES, default: 'remote' },
    source: { type: String, enum: SOURCES, default: 'other' },
    salaryMin: { type: Number, min: 0, default: null },
    salaryMax: { type: Number, min: 0, default: null },
    jobUrl: { type: String, trim: true, maxlength: 500, default: '' },
    notes: { type: String, trim: true, maxlength: 5000, default: '' },
    appliedDate: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

applicationSchema.index({ user: 1, createdAt: -1 });
applicationSchema.index({ user: 1, company: 1 });

applicationSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    if (ret.user) ret.user = String(ret.user);
    return ret;
  },
});

export const Application = mongoose.model('Application', applicationSchema);
