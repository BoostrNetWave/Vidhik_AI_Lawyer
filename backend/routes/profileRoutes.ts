import express, { Router } from 'express';
import { getProfile, updateProfile, getPayouts, updatePayouts, uploadAvatar, uploadDocument, submitVerification, updatePassword, getPublicLawyers } from '../controllers/profileController.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for avatar uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) {
            cb(null, true);
        } else {
            cb(new Error('Only images are allowed'));
        }
    }
});

const uploadDocumentMulter = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, path.join(__dirname, '../uploads'));
        },
        filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            cb(null, 'kyc-' + uniqueSuffix + path.extname(file.originalname));
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|pdf/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = /jpeg|jpg|png|pdf/.test(file.mimetype);
        if (extname && mimetype) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF, JPG, and PNG files are allowed'));
        }
    }
});

const router: Router = express.Router();

// Profile routes
router.get('/profile/:userId', getProfile);
router.put('/profile/:userId', updateProfile);
router.post('/profile/upload-avatar', upload.single('avatar'), uploadAvatar);
router.post('/profile/upload-document', uploadDocumentMulter.single('document'), uploadDocument);
router.post('/profile/submit-verification', submitVerification);
router.post('/profile/password', updatePassword);

// Payout routes
router.get('/payouts/:userId', getPayouts);
router.post('/payouts', updatePayouts);

// Public routes
router.get('/public/lawyers', getPublicLawyers);

export default router;
