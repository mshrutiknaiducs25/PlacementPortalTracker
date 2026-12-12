const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const dir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, dir),
  filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const valid = (ext === ".pdf" && file.mimetype === "application/pdf") ||
      (ext === ".docx" && file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    cb(valid ? null : new Error("Only PDF and DOCX resumes are allowed."), valid);
  }
});
module.exports = { upload, uploadDir: dir };
