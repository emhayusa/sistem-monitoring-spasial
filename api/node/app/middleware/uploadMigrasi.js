const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Setup upload directory
const uploadDir = path.join(__basedir, "/app/resources/static/assets/migrasi/temp/");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const fileName = `${Date.now()}_${file.originalname}`;
    cb(null, fileName);
  }
});

// File filter for ZIP files only
const fileFilter = (req, file, cb) => {
  const isZip = file.originalname.toLowerCase().endsWith('.zip');
  if (isZip) {
    cb(null, true);
  } else {
    cb(new Error('Only ZIP files are allowed'), false);
  }
};

// Multer configuration
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB
    files: 1
  }
}).single('file');

// Error handling wrapper
module.exports = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({
        message: err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 500MB)' : err.message
      });
    }
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    next();
  });
};