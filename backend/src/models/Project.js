import mongoose from 'mongoose';

const requirementSchema = new mongoose.Schema(
  {
    reqId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    explanation: { type: String, required: true, trim: true },
    sourceQuote: { type: String, default: '' },
    clarificationReason: { type: String, default: '' },
    classification: {
      type: String,
      enum: ['CONFIRMED', 'UNCLEAR', 'MISSING'],
      required: true,
    },
    includedInBrief: { type: Boolean, default: true },
  },
  { _id: false }
);

const riskSchema = new mongoose.Schema(
  {
    riskId: { type: String, required: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['scope', 'deadline', 'complexity', 'team', 'dependencies', 'resources', 'constraints'],
      default: 'scope',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    explanation: { type: String, required: true },
    evidenceQuote: { type: String, default: '' },
  },
  { _id: false }
);

const suggestionSchema = new mongoose.Schema(
  {
    suggestionId: { type: String, required: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['feature', 'usability', 'architecture', 'security', 'process'],
      default: 'feature',
    },
    description: { type: String, required: true },
    rationale: { type: String, default: '' },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    relatedRequirementId: { type: String, default: '' },
    question: { type: String, required: true },
    reason: { type: String, default: '' },
    resolved: { type: Boolean, default: false },
  },
  { _id: false }
);

const checklistItemSchema = new mongoose.Schema(
  {
    itemId: { type: String, required: true },
    requirementId: { type: String, default: '' },
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    clientName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    status: {
      type: String,
      enum: ['draft', 'needs_clarification', 'ready', 'completed'],
      default: 'draft',
    },
    originalRequest: {
      type: String,
      required: [true, 'Original client request is required'],
      trim: true,
      minlength: 10,
    },
    teamContext: {
      availableTime: { type: String, default: '' },
      teamSize: { type: String, default: '' },
      skills: { type: String, default: '' },
      tools: { type: String, default: '' },
      constraints: { type: String, default: '' },
    },
    analysis: {
      isAnalyzed: { type: Boolean, default: false },
      analysisSource: {
        type: String,
        enum: ['gemini', 'groq', 'demo', null],
        default: null,
      },
      modelName: { type: String, default: '' },
      analyzedAt: { type: Date, default: null },
      summary: { type: String, default: '' },
      requirements: { type: [requirementSchema], default: [] },
      risks: { type: [riskSchema], default: [] },
      feasibility: {
        status: {
          type: String,
          enum: ['achievable', 'at_risk', 'insufficient_info', 'unrealistic'],
          default: 'insufficient_info',
        },
        score: { type: Number, min: 0, max: 100, default: 0 },
        summary: { type: String, default: '' },
        concerns: { type: [String], default: [] },
        missingInfo: { type: [String], default: [] },
        breakdown: {
          type: [
            {
              factor: { type: String, required: true },
              status: {
                type: String,
                enum: ['strong', 'moderate', 'risk', 'missing'],
                default: 'moderate',
              },
              score: { type: Number, min: 0, max: 100, default: 50 },
              detail: { type: String, default: '' },
            },
          ],
          default: [],
        },
        disclaimer: {
          type: String,
          default:
            'AI-assisted assessment based solely on available project details. This is decision support, not a delivery guarantee.',
        },
      },
      suggestions: { type: [suggestionSchema], default: [] },
      clientQuestions: { type: [questionSchema], default: [] },
      draftClientMessage: { type: String, default: '' },
    },
    brief: {
      overview: { type: String, default: '' },
      objectives: { type: [String], default: [] },
      confirmedRequirements: { type: [String], default: [] },
      includedRequirementIds: { type: [String], default: [] },
      features: { type: [String], default: [] },
      deliverables: { type: [String], default: [] },
      technicalRequirements: { type: [String], default: [] },
      deadlines: { type: String, default: '' },
      responsibilities: { type: String, default: '' },
      unresolvedQuestions: { type: [String], default: [] },
      customNotes: { type: String, default: '' },
      lastUpdatedAt: { type: Date, default: null },
    },
    checklist: {
      type: [checklistItemSchema],
      default: [],
    },
    pendingComparison: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    history: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { timestamps: true }
);

export const Project = mongoose.model('Project', projectSchema);
