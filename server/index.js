const { validateRequiredEnv } = require('./config/env');

// Fail fast before binding the port if required env vars are missing
if (process.env.VERCEL !== '1' && require.main === module) {
  try {
    validateRequiredEnv();
  } catch (err) {
    console.error(`[Startup Error] ${err.message}`);
    process.exit(1);
  }
}

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

function startServer() {
  const server = app.listen(PORT, () => {
    console.log(`The Kraving Korner API listening on http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    console.error('Server listen error:', err.message);
    process.exit(1);
  });

  if (process.env.MONGO_URI) {
    connectDB()
      .then(() => console.log('Connected to MongoDB'))
      .catch((err) => {
        console.warn('Initial MongoDB connection warning:', err.message);
      });
  } else {
    console.warn('MONGO_URI is not set. Configure MONGO_URI in server/.env.');
  }
}

if (process.env.VERCEL !== '1' && require.main === module) {
  startServer();
}

module.exports = app;
