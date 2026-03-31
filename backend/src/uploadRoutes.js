const express = require('express');
const multer = require('multer');
const path = require('path');

// Define the storage destination and file naming
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Save files in the 'uploads' directory
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

// Initialize multer with the defined storage settings
const upload = multer({ storage: storage });

const router = express.Router();

// Route to handle file uploads
router.post('/upload', upload.single('configFile'), (req, res) => {
  try {
    res.status(200).json({ message: 'File uploaded successfully', file: req.file });
  } catch (error) {
    res.status(500).json({ message: 'File upload failed', error });
  }
});

module.exports = router;