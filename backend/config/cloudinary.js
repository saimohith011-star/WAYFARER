const cloudinary = require('cloudinary').v2;

const isConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET &&
  process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name'
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('[Cloudinary] Initialized with Cloud Name:', process.env.CLOUDINARY_CLOUD_NAME);
} else {
  console.log('[Cloudinary] Running in development mock/data-URL mode. Set CLOUDINARY_* in .env for production CDN uploads.');
}

const uploadToCloudinary = async (fileBuffer, options = {}) => {
  if (isConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'wayfarer_convoy',
          resource_type: 'auto',
          ...options,
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            public_id: result.public_id,
            format: result.format,
            bytes: result.bytes,
            created_at: result.created_at,
          });
        }
      );
      uploadStream.end(fileBuffer);
    });
  }

  // Resilient fallback: Data URI representation
  const mimeType = options.mimetype || 'image/jpeg';
  const base64Data = fileBuffer.toString('base64');
  const dataUri = `data:${mimeType};base64,${base64Data}`;
  return {
    url: dataUri,
    public_id: `local_fallback_${Date.now()}`,
    format: mimeType.split('/')[1] || 'jpeg',
    bytes: fileBuffer.length,
    created_at: new Date().toISOString(),
  };
};

module.exports = {
  cloudinary,
  isConfigured,
  uploadToCloudinary,
};
