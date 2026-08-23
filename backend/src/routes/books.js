const express = require('express');
const multer = require('multer');
const FormData = require('form-data');
const { requireAdmin } = require('../middleware/auth');
const { AI_SERVICE_URL } = require('../services/aiClient');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') return cb(new Error('Only PDF files are supported'));
    cb(null, true);
  },
});

// POST /api/admin/books/upload -> forwards the PDF to the Python AI engine's
// PyMuPDF + TextRank pipeline, which extracts and summarizes it into pending notes.
router.post('/upload', requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded (field name must be "file")' });
    const { subjectId, topicId, subtopicId, bookTitle } = req.body;
    if (!subjectId) return res.status(400).json({ error: 'subjectId is required' });

    const form = new FormData();
    form.append('file', req.file.buffer, { filename: req.file.originalname, contentType: 'application/pdf' });
    form.append('subjectId', subjectId);
    if (topicId) form.append('topicId', topicId);
    if (subtopicId) form.append('subtopicId', subtopicId);
    form.append('addedBy', req.user.id);
    if (bookTitle) form.append('bookTitle', bookTitle);

    const buffer = form.getBuffer();
    const aiRes = await fetch(`${AI_SERVICE_URL}/extract-notes`, {
      method: 'POST', body: buffer, headers: form.getHeaders(),
    });
    const data = await aiRes.json();
    if (!aiRes.ok) return res.status(aiRes.status).json(data);

    res.status(201).json(data);
  } catch (err) { next(err); }
});

module.exports = router;
