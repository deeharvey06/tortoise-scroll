import mongoose from 'mongoose';

const { Schema } = mongoose;

const phaseSchema = new Schema({
  title: { type: String, required: true, maxlength: 200, trim: true },
  description: { type: String, default: '', maxlength: 4000 },
  objectives: { type: [String], default: [] },
  learningObjectives: { type: [String], default: [] },
  tasks: {
    type: [
      {
        title: { type: String, maxlength: 300 },
        complete: { type: Boolean, default: false },
      },
    ],
    default: [],
  },
  milestones: { type: [String], default: [] },
  completionCriteria: { type: [String], default: [] },
  status: {
    type: String,
    enum: ['upcoming', 'current', 'complete', 'archived'],
    default: 'upcoming',
  },
  startDate: { type: Date, default: null },
  targetDate: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  notes: { type: String, default: '', maxlength: 4000 },
  lessonsLearned: { type: String, default: '', maxlength: 4000 },
  reviewHistory: {
    type: [{ at: Date, note: { type: String, maxlength: 4000 } }],
    default: [],
  },
  sortOrder: { type: Number, default: 0 },
});

const developmentPlanSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, maxlength: 200, trim: true },
    description: { type: String, default: '', maxlength: 4000 },
    status: {
      type: String,
      enum: ['active', 'completed', 'archived'],
      default: 'active',
    },
    active: { type: Boolean, default: true },
    currentPhaseId: { type: Schema.Types.ObjectId, default: null },
    phases: { type: [phaseSchema], default: [] },
    legacyCurrentPhase: { type: Number, default: undefined },
    legacyPhases: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true }
);

developmentPlanSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('DevelopmentPlan', developmentPlanSchema);
