const mongoose = require('mongoose');

const CUISINES = ['American', 'Mexican', 'French', 'Indian', 'Italian', 'Korean', 'Chinese', 'Other'];
const RECIPE_STATUSES = ['draft', 'published'];

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
    },
    quantity: {
      type: String,
      required: [true, 'Ingredient quantity is required'],
      trim: true,
    },
    group: {
      type: String,
      default: '',
      trim: true,
      maxlength: [60, 'Ingredient group cannot exceed 60 characters'],
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    imagePublicId: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: false }
);

const stepStageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Stage title is required'],
      trim: true,
      maxlength: [80, 'Stage title cannot exceed 80 characters'],
    },
    steps: {
      type: [String],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) && arr.some((step) => typeof step === 'string' && step.trim().length > 0),
        message: 'Each stage must contain at least one step',
      },
    },
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Dish title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      unique: true,
      index: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Short description is required'],
      trim: true,
    },
    cuisine: {
      type: String,
      required: [true, 'Cuisine is required'],
      enum: CUISINES,
      default: 'American',
    },
    status: {
      type: String,
      enum: RECIPE_STATUSES,
      default: 'published',
      index: true,
    },
    prepTime: {
      type: String,
      default: '25 mins',
      trim: true,
    },
    servings: {
      type: String,
      default: '2 servings',
      trim: true,
    },
    servingLabel: {
      type: String,
      default: '',
      trim: true,
      maxlength: [80, 'Serving label cannot exceed 80 characters'],
    },
    withoutOnionGarlic: {
      type: Boolean,
      default: false,
      index: true,
    },
    ingredientCount: {
      type: Number,
      default: 0,
      index: true,
    },
    isFiveIngredients: {
      type: Boolean,
      default: false,
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    mainImage: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator(val) {
          if (this.status === 'published') {
            return typeof val === 'string' && val.trim().length > 0;
          }
          return true;
        },
        message: 'Main finished dish image is required to publish a recipe',
      },
    },
    mainImagePublicId: {
      type: String,
      default: '',
      trim: true,
    },
    ingredients: {
      type: [ingredientSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one ingredient is required',
      },
    },
    instructions: {
      type: [String],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) && arr.some((step) => typeof step === 'string' && step.trim().length > 0),
        message: 'At least one instruction step is required',
      },
    },
    stepStages: {
      type: [stepStageSchema],
      default: [],
    },
    likes: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

function slugifyTitle(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'recipe';
}

recipeSchema.pre('validate', function (next) {
  if (Array.isArray(this.ingredients)) {
    this.ingredients = this.ingredients.filter(
      (item) => item && (String(item.name || '').trim() || String(item.quantity || '').trim())
    );
    this.ingredientCount = this.ingredients.length;
    this.isFiveIngredients = this.ingredientCount > 0 && this.ingredientCount <= 5;
  } else {
    this.ingredientCount = 0;
    this.isFiveIngredients = false;
  }

  if (Array.isArray(this.stepStages) && this.stepStages.length > 0) {
    this.stepStages = this.stepStages
      .map((stage) => ({
        title: String(stage?.title || '').trim(),
        steps: Array.isArray(stage?.steps)
          ? stage.steps.map((step) => String(step || '').trim()).filter(Boolean)
          : [],
      }))
      .filter((stage) => stage.title || stage.steps.length > 0);

    if (this.stepStages.length > 0) {
      // Auto-sync flat instructions array for backward compatibility & search
      this.instructions = this.stepStages.flatMap((stage) => stage.steps);
    }
  } else {
    this.stepStages = [];
  }

  if (Array.isArray(this.instructions)) {
    this.instructions = this.instructions
      .map((step) => String(step || '').trim())
      .filter(Boolean);
  }

  if (!this.slug && this.title) {
    this.slug = slugifyTitle(this.title);
  }

  next();
});

// Compound indexes for filtered & paginated public/admin queries
recipeSchema.index(
  { status: 1, cuisine: 1, withoutOnionGarlic: 1, ingredientCount: 1, createdAt: -1 },
  { name: 'status_cuisine_noOG_ingCount_created' }
);
recipeSchema.index({ status: 1, createdAt: -1 }, { name: 'status_created' });
recipeSchema.index(
  { title: 'text', description: 'text', 'ingredients.name': 'text' },
  { name: 'recipe_text_search' }
);

const Recipe = mongoose.models.Recipe || mongoose.model('Recipe', recipeSchema);

module.exports = Recipe;
module.exports.CUISINES = CUISINES;
module.exports.RECIPE_STATUSES = RECIPE_STATUSES;
module.exports.slugifyTitle = slugifyTitle;
