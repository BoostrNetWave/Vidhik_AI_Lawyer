import express, { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { protect } from '../middleware/authMiddleware.js';
import {
    getMyApplication,
    saveProfileStep,
    uploadKycDocument,
    streamKycDocument,
    submitApplication
} from '../controllers/verificationController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `kyc-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        if (['.pdf', '.jpg', '.jpeg', '.png'].includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed'));
        }
    }
});

const router: Router = express.Router();

router.get('/application', protect, getMyApplication);
router.put('/profile', protect, saveProfileStep);
router.post('/upload-doc', protect, upload.single('document'), uploadKycDocument);
router.get('/doc', streamKycDocument);
router.post('/submit', protect, submitApplication);
router.post('/resubmit', protect, submitApplication);

export default router;
