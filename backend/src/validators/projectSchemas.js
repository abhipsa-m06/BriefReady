import { z } from 'zod';

const teamContextSchema = z
  .object({
    availableTime: z.string().max(120).optional().default(''),
    teamSize: z.string().max(80).optional().default(''),
    skills: z.string().max(240).optional().default(''),
    tools: z.string().max(240).optional().default(''),
    constraints: z.string().max(300).optional().default(''),
  })
  .optional();

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(140),
  clientName: z.string().trim().max(120).optional().default(''),
  originalRequest: z
    .string()
    .trim()
    .min(10, 'Please enter at least 10 characters describing the client request')
    .max(15000),
  teamContext: teamContextSchema,
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  clientName: z.string().trim().max(120).optional(),
  originalRequest: z.string().trim().min(10).max(15000).optional(),
  teamContext: teamContextSchema,
  status: z.enum(['draft', 'needs_clarification', 'ready', 'completed']).optional(),
});

export const analyzeProjectSchema = z.object({
  forceDemo: z.boolean().optional().default(false),
  teamContext: teamContextSchema,
});

export const updateBriefSchema = z.object({
  overview: z.string().max(4000).optional(),
  objectives: z.array(z.string().max(400)).optional(),
  includedRequirementIds: z.array(z.string()).optional(),
  features: z.array(z.string().max(400)).optional(),
  deliverables: z.array(z.string().max(400)).optional(),
  technicalRequirements: z.array(z.string().max(400)).optional(),
  deadlines: z.string().max(1000).optional(),
  responsibilities: z.string().max(2000).optional(),
  unresolvedQuestions: z.array(z.string().max(500)).optional(),
  customNotes: z.string().max(4000).optional(),
  status: z.enum(['draft', 'needs_clarification', 'ready', 'completed']).optional(),
});

export const toggleChecklistSchema = z.object({
  completed: z.boolean(),
});

export const addChecklistItemSchema = z.object({
  title: z.string().trim().min(2, 'Deliverable title is required').max(200),
});

export const compareResponseSchema = z.object({
  clientResponseText: z
    .string()
    .trim()
    .min(5, 'Please paste the client response (at least 5 characters)')
    .max(15000),
  forceDemo: z.boolean().optional().default(false),
});

export const resolveComparisonSchema = z.object({
  decisions: z.record(z.enum(['approved', 'rejected'])),
});
