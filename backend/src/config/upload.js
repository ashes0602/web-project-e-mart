const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const multer = require('multer');
const { AppError } = require('../middleware/errorHandler');

const UPLOAD_ROOT = process.env.VERCEL
  ? path.join(os.tmpdir(), 'marketsphere-uploads')
  : path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_DOC_MIME = new Set([
  ...ALLOWED_IMAGE_MIME,
  'application/pdf',
]);

function makeStorage(subdir) {
  const targetDir = path.join(UPLOAD_ROOT, subdir);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  });
}

function createUploader(subdir, allowPdf = false, maxSizeMb = 5) {
  const allowed = allowPdf ? ALLOWED_DOC_MIME : ALLOWED_IMAGE_MIME;
  return multer({
    storage: makeStorage(subdir),
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!allowed.has(file.mimetype)) {
        return cb(
          new AppError(
            `Unsupported file type (${file.mimetype}). Allowed: ${Array.from(allowed).join(', ')}`,
            400
          )
        );
      }
      return cb(null, true);
    },
  });
}

module.exports = {
  UPLOAD_ROOT,
  productImageUpload: createUploader('products', false, 5),
  vendorDocUpload: createUploader('vendors', true, 10),
  evidenceUpload: createUploader('returns', false, 5),
};
