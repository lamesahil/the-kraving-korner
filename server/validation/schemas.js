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
  image: optionalHttpUrlSchema.optional().default(''),
  imagePublicId: publicIdSchema,
});

const createRecipeSchema = z.object({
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
  prepTime: z.string().trim().max(60, 'Prep time is too long.').optional().default('25 mins'),
  servings: z.string().trim().max(60, 'Servings text is too long.').optional().default('2 servings'),
  withoutOnionGarlic: z.boolean().optional().default(false),
  featured: z.boolean().optional().default(false),
  mainImage: httpUrlSchema,
  mainImagePublicId: publicIdSchema,
  ingredients: z
    .array(ingredientInputSchema)
    .min(1, 'At least one ingredient is required.')
    .max(50, 'Cannot exceed 50 ingredients.'),
  instructions: z
    .array(
      z.string().trim().min(1, 'Instruction step cannot be empty.').max(1000, 'Step is too long.')
    )
    .min(1, 'At least one instruction step is required.')
    .max(50, 'Cannot exceed 50 steps.'),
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
    withoutOnionGarlic: z.boolean().optional(),
    featured: z.boolean().optional(),
    mainImage: httpUrlSchema.optional(),
    mainImagePublicId: z.string().trim().max(240).optional(),
    ingredients: z.array(ingredientInputSchema).min(1).max(50).optional(),
    instructions: z
      .array(z.string().trim().min(1, 'Instruction step cannot be empty.').max(1000))
      .min(1)
      .max(50)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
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
