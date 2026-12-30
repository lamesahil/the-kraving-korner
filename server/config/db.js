const mongoose = require('mongoose');

let cached = global.__kitchenHubMongoose;

if (!cached) {
  cached = global.__kitchenHubMongoose = { conn: null, promise: null };
}

function isDbUnavailableError(err) {
  if (!err) return false;
  const names = [
    'MongooseServerSelectionError',
    'MongoServerSelectionError',
    'MongoNetworkError',
    'MongoNetworkTimeoutError',
    'MongoTimeoutError',
  ];
  return names.includes(err.name);
}

async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    const err = new Error('Database not connected: MONGO_URI environment variable is not defined.');
    err.statusCode = 503;
    throw err;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((err) => {
        cached.promise = null;
        if (isDbUnavailableError(err)) {
          const wrapped = new Error(
            'Database not connected. Verify your MongoDB Atlas Network Access / IP whitelist.'
          );
          wrapped.statusCode = 503;
          wrapped.name = err.name;
          wrapped.cause = err;
          throw wrapped;
        }
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectDB;
module.exports.isDbUnavailableError = isDbUnavailableError;
