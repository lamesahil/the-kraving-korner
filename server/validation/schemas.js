const { z } = require('zod');
const { CUISINES, RECIPE_STATUSES } = require('../models/Recipe');

const httpUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_err) {
      return false;
    }
  }, 'Must be a valid http:// or https:// URL.');

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_err) {
      return false;
    }
  }, 'Image URL must start with http:// or https://.');

const publicIdSchema = z
  .string()
  .trim()
  .max(240, 'Cloudinary public_id is too long.')
  .optional()
  .default('');

const ingredientInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingredient name is required.')
    .max(120, 'Ingredient name is too long.'),
  quantity: z
    .string()
    .trim()
    .min(1, 'Ingredient quantity is required.')
    .max(60, 'Ingredient quantity is too long.'),
  group: z
    .string()
    .trim()
    .max(60, 'Ingredient group cannot exceed 60 characters.')
    .optional()
    .default(''),
  image: optionalHttpUrlSchema.optional().default(''),
  imagePublicId: publicIdSchema,
});

const instructionStepSchema = z
  .string()
  .trim()
  .min(1, 'Instruction step cannot be empty.')
  .max(1000, 'Step is too long.');

const stepStageInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Stage title is required.')
    .max(80, 'Stage title cannot exceed 80 characters.'),
  steps: z
    .array(instructionStepSchema)
    .min(1, 'Each stage must contain at least one step.')
    .max(50, 'Cannot exceed 50 steps per stage.'),
});

const createRecipeSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Dish title is required.')
      .max(140, 'Title cannot exceed 140 characters.'),
    slug: z.string().trim().max(160, 'Slug is too long.').optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Short description is required.')
      .max(2000, 'Description is too long.'),
    cuisine: z.enum(CUISINES, { error: 'Invalid cuisine selection.' }).default('American'),
    status: z
      .enum(RECIPE_STATUSES, { error: 'Status must be draft or published.' })
      .default('published'),
    prepTime: z.string().trim().max(60, 'Prep time is too long.').optional().default(''),
    servings: z.string().trim().max(60, 'Servings text is too long.').optional().default('2 servings'),
    servingLabel: z
      .string()
      .trim()
      .max(80, 'Serving label cannot exceed 80 characters.')
      .optional()
      .default(''),
    withoutOnionGarlic: z.boolean().optional().default(false),
    featured: z.boolean().optional().default(false),
    mainImage: optionalHttpUrlSchema.optional().default(''),
    mainImagePublicId: publicIdSchema,
    ingredients: z
      .array(ingredientInputSchema)
      .min(1, 'At least one ingredient is required.')
      .max(50, 'Cannot exceed 50 ingredients.'),
    instructions: z.array(instructionStepSchema).max(50, 'Cannot exceed 50 steps.').optional(),
    stepStages: z.array(stepStageInputSchema).max(12, 'Cannot exceed 12 stages.').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'published' && (!data.mainImage || !data.mainImage.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mainImage'],
        message: 'Main finished dish image is required to publish a recipe.',
      });
    }
    const hasStages = Array.isArray(data.stepStages) && data.stepStages.length > 0;
    const hasFlat = Array.isArray(data.instructions) && data.instructions.length > 0;
    if (!hasStages && !hasFlat) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['instructions'],
        message: 'At least one instruction step (or stage with steps) is required.',
      });
    }
  });

const updateRecipeSchema = z
  .object({
    title: z.string().trim().min(1, 'Dish title cannot be empty.').max(140).optional(),
    slug: z.string().trim().max(160).optional(),
    description: z.string().trim().min(1, 'Short description cannot be empty.').max(2000).optional(),
    cuisine: z.enum(CUISINES, { error: 'Invalid cuisine selection.' }).optional(),
    status: z.enum(RECIPE_STATUSES, { error: 'Status must be draft or published.' }).optional(),
    prepTime: z.string().trim().max(60).optional(),
    servings: z.string().trim().max(60).optional(),
    servingLabel: z.string().trim().max(80, 'Serving label cannot exceed 80 characters.').optional(),
    withoutOnionGarlic: z.boolean().optional(),
    featured: z.boolean().optional(),
    mainImage: optionalHttpUrlSchema.optional(),
    mainImagePublicId: z.string().trim().max(240).optional(),
    ingredients: z.array(ingredientInputSchema).min(1).max(50).optional(),
    instructions: z.array(instructionStepSchema).max(50).optional(),
    stepStages: z.array(stepStageInputSchema).max(12, 'Cannot exceed 12 stages.').optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [],
        message: 'Provide at least one field to update.',
      });
    }
    const clearingStages = Array.isArray(data.stepStages) && data.stepStages.length === 0;
    const emptyFlat = Array.isArray(data.instructions) && data.instructions.length === 0;
    if (emptyFlat && !(Array.isArray(data.stepStages) && data.stepStages.length > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['instructions'],
        message: 'At least one instruction step is required.',
      });
    }
    if (clearingStages && data.instructions !== undefined && data.instructions.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['instructions'],
        message: 'At least one instruction step is required when clearing stages.',
      });
    }
  });

const commentInputSchema = z.object({
  text: z
    .string({ error: 'Comment text is required.' })
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(500, 'Comment cannot exceed 500 characters.'),
});

function formatZodError(zodErr) {
  const details = (zodErr.issues || []).map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
  return {
    error: details.length > 0 ? details[0].message : 'Validation failed.',
    details,
  };
}

module.exports = {
  createRecipeSchema,
  updateRecipeSchema,
  commentInputSchema,
  formatZodError,
};
