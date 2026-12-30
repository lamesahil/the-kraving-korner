const { v2: cloudinary } = require('cloudinary');

function getCloudinaryEnv() {
  return {
    cloud_name: String(process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    api_key: String(process.env.CLOUDINARY_API_KEY || '').trim(),
    api_secret: String(process.env.CLOUDINARY_API_SECRET || '').trim(),
  };
}

function isCloudinaryConfigured() {
  const { cloud_name, api_key, api_secret } = getCloudinaryEnv();
  return Boolean(cloud_name && api_key && api_secret);
}

function configureCloudinary() {
  const creds = getCloudinaryEnv();
  if (!creds.cloud_name || !creds.api_key || !creds.api_secret) {
    return false;
  }
  cloudinary.config({
    cloud_name: creds.cloud_name,
    api_key: creds.api_key,
    api_secret: creds.api_secret,
    secure: true,
  });
  return true;
}

function normalizeCloudinaryError(error) {
  const rawMessage =
    (error && (error.message || (error.error && error.error.message))) ||
    'Cloudinary upload failed.';
  const httpCode = error && (error.http_code || error.statusCode);

  const err = new Error(
    /cloud_name/i.test(rawMessage)
      ? `Cloudinary rejected CLOUDINARY_CLOUD_NAME: ${rawMessage}. Verify your exact Cloud Name in the Cloudinary dashboard.`
      : `Cloudinary upload failed: ${rawMessage}`
  );
  err.name = 'CloudinaryError';
  err.expose = true;
  err.statusCode =
    typeof httpCode === 'number' && httpCode >= 400 && httpCode < 600
      ? httpCode === 401
        ? 502
        : httpCode
      : 502;
  return err;
}

function uploadBufferToCloudinary(buffer, folder = 'kitchen-hub', timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    if (!configureCloudinary()) {
      const err = new Error(
        'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
      );
      err.statusCode = 503;
      err.expose = true;
      return reject(err);
    }

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      const err = new Error('Uploaded image file is empty.');
      err.statusCode = 400;
      return reject(err);
    }

    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(value);
    };

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        timeout: timeoutMs,
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return finish(reject, normalizeCloudinaryError(error));
        if (!result || !result.secure_url) {
          const err = new Error('Cloudinary did not return an image URL.');
          err.statusCode = 502;
          err.expose = true;
          return finish(reject, err);
        }
        return finish(resolve, result);
      }
    );

    const timer = setTimeout(() => {
      const err = new Error('Cloudinary upload timed out. Please check your credentials and network.');
      err.statusCode = 504;
      err.expose = true;
      try {
        stream.destroy();
      } catch (_ignore) {
        // Ignore stream destroy errors on timeout
      }
      finish(reject, err);
    }, timeoutMs);

    stream.on('error', (error) => {
      finish(reject, normalizeCloudinaryError(error));
    });

    stream.end(buffer);
  });
}

// Safe orphan cleanup: skips missing publicId or unconfigured Cloudinary without throwing
async function destroyCloudinaryAsset(publicId) {
  const id = typeof publicId === 'string' ? publicId.trim() : '';
  if (!id || !configureCloudinary()) {
    return { skipped: true };
  }
  try {
    const result = await cloudinary.uploader.destroy(id, {
      resource_type: 'image',
      invalidate: true,
    });
    return result;
  } catch (err) {
    console.warn(`[The Kitchen Korner Cloudinary] Failed to destroy asset "${id}":`, err.message);
    return { skipped: true, error: err.message };
  }
}

async function destroyCloudinaryAssets(publicIds) {
  const uniqueIds = Array.from(
    new Set(
      (publicIds || [])
        .filter((id) => typeof id === 'string')
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );
  if (uniqueIds.length === 0) return [];
  return Promise.all(uniqueIds.map((id) => destroyCloudinaryAsset(id)));
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  destroyCloudinaryAsset,
  destroyCloudinaryAssets,
};
