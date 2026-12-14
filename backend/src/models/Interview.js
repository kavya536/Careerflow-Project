import mongoose from 'mongoose';
import { INTERVIEW_MODES, INTERVIEW_OUTCOMES, INTERVIEW_ROUNDS, INTERVIEW_STATUSES } from '../constants.js';

const interviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    round: { type: String, enum: INTERVIEW_ROUNDS, required: true },
    mode: { type: String, enum: INTERVIEW_MODES, default: 'video' },
    status: { type: String, enum: INTERVIEW_STATUSES, default: 'scheduled' },
    outcome: { type: String, enum: INTERVIEW_OUTCOMES, default: 'pending' },
    scheduledAt: { type: Date, required: true },
    interviewer: { type: String, trim: true, maxlength: 120, default: '' },
    locationOrLink: { type: String, trim: true, maxlength: 300, default: '' },
    feedback: { type: String, trim: true, maxlength: 5000, default: '' },
  },
  { timestamps: true },
);

interviewSchema.index({ user: 1, scheduledAt: 1 });

interviewSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    if (ret.user) ret.user = String(ret.user);
    if (ret.application && typeof ret.application === 'object' && ret.application._id) {
      ret.application.id = String(ret.application._id);
      delete ret.application._id;
      delete ret.application.__v;
    } else if (ret.application) {
      ret.application = String(ret.application);
    }
    return ret;
  },
});

export const Interview = mongoose.model('Interview', interviewSchema);
