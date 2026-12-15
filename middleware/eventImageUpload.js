const multer = require('multer');
const { getEventImageExtension } = require('../services/eventImageService');

const parser = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter(req, file, callback) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype)) {
      return callback(new Error('Choose a PNG, JPG, or WebP image file.'));
    }

    return callback(null, true);
  },
}).single('coverImage');

function parseEventImageUpload(req, res, next) {
  parser(req, res, (error) => {
    if (error) {
      req.fileUploadError = error.code === 'LIMIT_FILE_SIZE'
        ? 'Image must be 5 MB or smaller.'
        : error.message;
      return next();
    }

    if (req.file && !getEventImageExtension(req.file)) {
      req.file = undefined;
      req.fileUploadError = 'Choose a valid PNG, JPG, or WebP image file.';
    }

    return next();
  });
}

module.exports = {
  parseEventImageUpload,
};
