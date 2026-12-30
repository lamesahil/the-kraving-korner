const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const connectDB = require('./config/db');
const Recipe = require('./models/Recipe');
const SAMPLE_RECIPES = require('./data/sampleRecipes');

async function seedDatabase() {
  if (!process.env.MONGO_URI) {
    console.error('Error: MONGO_URI is missing. Copy server/.env.example to server/.env and set MONGO_URI.');
    process.exit(1);
  }

  await connectDB();
  console.log('Connected to MongoDB. Seeding The Kitchen Korner recipes...');

  await Recipe.deleteMany({});
  const inserted = await Recipe.create(SAMPLE_RECIPES);

  console.log(`Seeded ${inserted.length} recipes successfully:`);
  inserted.forEach((r) => {
    console.log(
      `- ${r.title} [${r.cuisine}] | 5-Ing: ${r.isFiveIngredients} | No Onion/Garlic: ${r.withoutOnionGarlic}`
    );
  });

  process.exit(0);
}

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
