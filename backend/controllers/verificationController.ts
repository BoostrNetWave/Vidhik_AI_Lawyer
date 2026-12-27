import { Response } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import LawyerApplication, { ApplicationStatus } from '../models/LawyerApplication.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { getGridFSBucket, getMimeType, saveFileToGridFS } from '../utils/gridfsStorage.js';
import { signKycDocToken, verifyKycDocToken } from '../utils/kycToken.js';
import { sendEmail } from '../utils/emailService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_DOC_TYPES = ['aadharCard', 'panCard', 'barCouncilCert', 'barCouncilIdCard', 'profilePhoto'] as const;
type KycDocType = typeof ALLOWED_DOC_TYPES[number];

const generateApplicationId = () => {
    const yr = new Date().getFullYear();
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `VID-LAW-${yr}-${rand}`;
};

const normalizeStatus = (raw?: string, isApproved?: boolean): ApplicationStatus => {
    if (isApproved) return 'APPROVED';
    const upper = String(raw || '').toUpperCase();
    if (['DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'RESUBMITTED', 'APPROVED', 'REJECTED'].includes(upper)) {
        return upper as ApplicationStatus;
    }
    if (raw === 'verified') return 'APPROVED';
    if (raw === 'pending_review') return 'PENDING_REVIEW';
    if (raw === 'rejected') return 'REJECTED';
    return 'DRAFT';
};

const validateMagicBytes = (filePath: string, ext: string): boolean => {
    try {
        const fd = fs.openSync(filePath, 'r');
        const buf = Buffer.alloc(8);
        fs.readSync(fd, buf, 0, 8, 0);
        fs.closeSync(fd);
        if (ext === '.pdf') {
            return buf.slice(0, 4).toString('ascii') === '%PDF';
        }
        if (ext === '.png') {
            return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
        }
        if (ext === '.jpg' || ext === '.jpeg') {
            return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        }
        return false;
    } catch {
        return false;
    }
};

const attachSignedDocUrls = (appObj: any, userId: string) => {
    const docs = appObj.documents || {};
    const signedDocs: Record<string, any> = {};
    for (const key of ['aadharCard', 'panCard', 'barCouncilCert', 'barCouncilIdCard']) {
        if (docs[key]?.filename) {
            const token = signKycDocToken(docs[key].filename, userId, 900);
            signedDocs[key] = {
                ...docs[key],
                signedUrl: `/verification/doc?token=${encodeURIComponent(token)}`
            };
        }
    }
    return {
        ...appObj,
        documents: signedDocs
    };
};

export const getMyApplication = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const user = await User.findOne({ userId }).select('-password -verificationOTP -otpExpires');
        if (!user) {
            res.status(404).json({ message: 'Lawyer account not found' });
            return;
        }

        let app = await LawyerApplication.findOne({ userId });
        if (!app) {
            const status = normalizeStatus(user.verificationStatus, user.isApproved);
            app = await LawyerApplication.create({
                userId: user.userId,
                userObjectId: user._id,
                applicationId: user.applicationId || generateApplicationId(),
                status,
                profile: {
                    fullName: user.fullName || '',
                    avatar: user.avatar || '',
                    dob: '',
                    gender: '',
                    email: user.email || '',
                    phone: user.phone || '',
                    address: user.location || '',
                    state: '',
                    district: '',
                    pinCode: '',
                    experienceYears: user.experience || '',
                    practiceAreas: user.practiceAreas || [],
                    barCouncilName: '',
                    barCouncilNumber: user.barCouncilNumber || '',
                    bio: user.bio || '',
                    aadharNumber: user.aadharNumber || '',
                    panNumber: user.panNumber || ''
                },
                auditLog: [{
                    action: 'APPLICATION_CREATED',
                    statusFrom: '',
                    statusTo: status,
                    actorId: user.userId,
                    actorName: user.fullName || user.email,
                    actorRole: 'lawyer',
                    comments: 'Initialized lawyer verification application',
                    timestamp: new Date()
                }]
            });
            if (!user.applicationId) {
                user.applicationId = app.applicationId;
                await user.save();
            }
        }

        const responseApp = attachSignedDocUrls(app.toObject(), user.userId);
        res.json({
            application: responseApp,
            isApproved: Boolean(user.isApproved),
            verificationStatus: normalizeStatus(app.status, user.isApproved)
        });
    } catch (error: any) {
        console.error('[Verification] getMyApplication error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const saveProfileStep = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const user = await User.findOne({ userId });
        if (!user) {
            res.status(404).json({ message: 'Lawyer account not found' });
            return;
        }

        let app = await LawyerApplication.findOne({ userId });
        if (!app) {
            res.status(404).json({ message: 'Application not initialized. Please reload.' });
            return;
        }

        if (['PENDING_REVIEW', 'UNDER_REVIEW', 'RESUBMITTED', 'APPROVED', 'REJECTED'].includes(app.status)) {
            res.status(403).json({
                message: `Application cannot be edited while status is ${app.status}`
            });
            return;
        }

        const incoming = req.body || {};
        const isCorrection = app.status === 'CORRECTION_REQUIRED';
        const allowedSections = app.correctionRequest?.sections || [];

        const canEditProfile = !isCorrection || allowedSections.length === 0 ||
            allowedSections.some(s => ['profile', 'basic', 'professional', 'identity'].includes(s.toLowerCase()));

        if (!canEditProfile) {
            res.status(403).json({
                message: 'Admin did not request profile changes. Please only update the requested document(s).'
            });
            return;
        }

        // Prevent duplicate identities against already approved or rejected applications
        if (incoming.barCouncilNumber) {
            const dupBar = await LawyerApplication.findOne({
                userId: { $ne: userId },
                'profile.barCouncilNumber': String(incoming.barCouncilNumber).trim(),
                status: { $in: ['APPROVED', 'REJECTED', 'PENDING_REVIEW', 'UNDER_REVIEW'] }
            });
            if (dupBar) {
                res.status(400).json({ message: 'This Bar Council Enrollment Number is already associated with another application.' });
                return;
            }
        }
        if (incoming.panNumber) {
            const dupPan = await LawyerApplication.findOne({
                userId: { $ne: userId },
                'profile.panNumber': String(incoming.panNumber).trim().toUpperCase(),
                status: { $in: ['APPROVED', 'REJECTED'] }
            });
            if (dupPan) {
                res.status(400).json({ message: 'This PAN Number is already associated with another verified/rejected application.' });
                return;
            }
        }

        const nextProfile = {
            ...app.profile,
            fullName: incoming.fullName !== undefined ? String(incoming.fullName).trim() : app.profile.fullName,
            dob: incoming.dob !== undefined ? String(incoming.dob).trim() : app.profile.dob,
            gender: incoming.gender !== undefined ? String(incoming.gender).trim() : app.profile.gender,
            phone: incoming.phone !== undefined ? String(incoming.phone).trim() : app.profile.phone,
            address: incoming.address !== undefined ? String(incoming.address).trim() : app.profile.address,
            state: incoming.state !== undefined ? String(incoming.state).trim() : app.profile.state,
            district: incoming.district !== undefined ? String(incoming.district).trim() : app.profile.district,
            pinCode: incoming.pinCode !== undefined ? String(incoming.pinCode).trim() : app.profile.pinCode,
            experienceYears: incoming.experienceYears !== undefined ? String(incoming.experienceYears).trim() : app.profile.experienceYears,
            practiceAreas: Array.isArray(incoming.practiceAreas) ? incoming.practiceAreas : app.profile.practiceAreas,
            barCouncilName: incoming.barCouncilName !== undefined ? String(incoming.barCouncilName).trim() : app.profile.barCouncilName,
            barCouncilNumber: incoming.barCouncilNumber !== undefined ? String(incoming.barCouncilNumber).trim() : app.profile.barCouncilNumber,
            bio: incoming.bio !== undefined ? String(incoming.bio).trim() : app.profile.bio,
            aadharNumber: incoming.aadharNumber !== undefined ? String(incoming.aadharNumber).trim() : app.profile.aadharNumber,
            panNumber: incoming.panNumber !== undefined ? String(incoming.panNumber).trim().toUpperCase() : app.profile.panNumber,
        };

        app.profile = nextProfile;
        await app.save();

        // Sync basic fields to User model (without exposing KYC docs publicly)
        user.fullName = nextProfile.fullName || user.fullName;
        user.phone = nextProfile.phone || user.phone;
        user.experience = nextProfile.experienceYears || user.experience;
        user.practiceAreas = nextProfile.practiceAreas || user.practiceAreas;
        user.barCouncilNumber = nextProfile.barCouncilNumber || user.barCouncilNumber;
        user.aadharNumber = nextProfile.aadharNumber || user.aadharNumber;
        user.panNumber = nextProfile.panNumber || user.panNumber;
        user.bio = nextProfile.bio || user.bio;
        user.location = [nextProfile.district, nextProfile.state].filter(Boolean).join(', ') || user.location;
        await user.save();

        res.json({
            message: 'Profile information saved successfully',
            application: attachSignedDocUrls(app.toObject(), userId)
        });
    } catch (error: any) {
        console.error('[Verification] saveProfileStep error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const uploadKycDocument = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!req.file) {
            res.status(400).json({ message: 'No file uploaded' });
            return;
        }

        const docType = req.body?.docType as KycDocType;
        if (!docType || !ALLOWED_DOC_TYPES.includes(docType)) {
            fs.unlink(req.file.path, () => {});
            res.status(400).json({ message: 'Invalid document type' });
            return;
        }

        const ext = path.extname(req.file.originalname || '').toLowerCase();
        if (!['.pdf', '.jpg', '.jpeg', '.png'].includes(ext)) {
            fs.unlink(req.file.path, () => {});
            res.status(400).json({ message: 'Only PDF, JPG, JPEG, and PNG files are permitted' });
            return;
        }

        if (docType === 'profilePhoto' && ext === '.pdf') {
            fs.unlink(req.file.path, () => {});
            res.status(400).json({ message: 'Profile photograph must be an image (JPG, JPEG, or PNG)' });
            return;
        }

        if (!validateMagicBytes(req.file.path, ext)) {
            fs.unlink(req.file.path, () => {});
            res.status(400).json({ message: 'Invalid or corrupted file signature detected. Upload rejected.' });
            return;
        }

        const app = await LawyerApplication.findOne({ userId });
        if (!app) {
            fs.unlink(req.file.path, () => {});
            res.status(404).json({ message: 'Application not found' });
            return;
        }

        if (['PENDING_REVIEW', 'UNDER_REVIEW', 'RESUBMITTED', 'APPROVED', 'REJECTED'].includes(app.status)) {
            fs.unlink(req.file.path, () => {});
            res.status(403).json({ message: `Documents cannot be modified while status is ${app.status}` });
            return;
        }

        if (app.status === 'CORRECTION_REQUIRED') {
            const sections = app.correctionRequest?.sections || [];
            if (sections.length > 0 && !sections.includes(docType) && !sections.includes('documents')) {
                fs.unlink(req.file.path, () => {});
                res.status(403).json({ message: `Only requested correction sections (${sections.join(', ')}) can be modified.` });
                return;
            }
        }

        await saveFileToGridFS(req.file.filename, req.file.path, req.file.mimetype);

        // Delete local temp copy for sensitive KYC documents (keep only in MongoDB GridFS)
        if (docType !== 'profilePhoto') {
            fs.unlink(req.file.path, () => {});
        }

        if (docType === 'profilePhoto') {
            const avatarUrl = `/uploads/${req.file.filename}`;
            app.profile.avatar = avatarUrl;
            await app.save();
            await User.findOneAndUpdate({ userId }, { $set: { avatar: avatarUrl } });
            res.json({
                docType,
                avatarUrl,
                application: attachSignedDocUrls(app.toObject(), userId)
            });
            return;
        }

        const prevDoc = (app.documents as any)?.[docType];
        const prevVersions = app.documentHistory.filter(h => h.docType === docType).length;

        const newMeta = {
            filename: req.file.filename,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            size: req.file.size,
            uploadedAt: new Date()
        };

        if (prevDoc?.filename) {
            app.documentHistory.push({
                docType,
                filename: prevDoc.filename,
                originalName: prevDoc.originalName || '',
                mimeType: prevDoc.mimeType || 'application/octet-stream',
                size: prevDoc.size || 0,
                version: prevVersions + 1,
                uploadedAt: prevDoc.uploadedAt || new Date(),
                replacedAt: new Date()
            });
        }

        app.set(`documents.${docType}`, newMeta);
        await app.save();

        res.json({
            docType,
            application: attachSignedDocUrls(app.toObject(), userId)
        });
    } catch (error: any) {
        console.error('[Verification] uploadKycDocument error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const streamKycDocument = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const token = String(req.query.token || '');
        const payload = verifyKycDocToken(token);
        if (!payload) {
            res.status(401).json({ message: 'Invalid or expired document access link' });
            return;
        }

        const bucket = getGridFSBucket();
        if (!bucket) {
            res.status(503).json({ message: 'Document storage unavailable' });
            return;
        }

        const files = await bucket.find({ filename: payload.filename }).toArray();
        if (!files || files.length === 0) {
            res.status(404).json({ message: 'Document not found' });
            return;
        }

        const mime = files[0].metadata?.contentType || getMimeType(payload.filename);
        res.setHeader('Content-Type', mime);
        res.setHeader('Cache-Control', 'private, no-store');
        res.setHeader('Content-Disposition', req.query.download === '1'
            ? `attachment; filename="${payload.filename}"`
            : `inline; filename="${payload.filename}"`);

        const stream = bucket.openDownloadStreamByName(payload.filename);
        stream.on('error', () => {
            if (!res.headersSent) res.status(404).json({ message: 'Document stream error' });
        });
        stream.pipe(res);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

const createAdminNotification = async (title: string, message: string, link = '/admin') => {
    try {
        const db = mongoose.connection.db;
        if (!db) return;
        const admins = await User.find({ role: 'admin' }).select('_id');
        const docs = admins.map(a => ({
            userId: a._id.toString(),
            userRole: 'admin',
            title,
            message,
            type: 'system',
            link,
            isRead: false,
            createdAt: new Date(),
            updatedAt: new Date()
        }));
        if (docs.length > 0) {
            await db.collection('notifications').insertMany(docs);
        }
    } catch (err) {
        console.warn('[Verification] Non-fatal admin notification error:', err);
    }
};

export const submitApplication = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const { declarationAccepted } = req.body || {};

        const user = await User.findOne({ userId });
        const app = await LawyerApplication.findOne({ userId });
        if (!user || !app) {
            res.status(404).json({ message: 'Application not found' });
            return;
        }

        if (app.status === 'REJECTED') {
            res.status(403).json({ message: 'This application has been permanently rejected and cannot be resubmitted.' });
            return;
        }
        if (['PENDING_REVIEW', 'UNDER_REVIEW', 'RESUBMITTED', 'APPROVED'].includes(app.status)) {
            res.status(400).json({ message: `Application is already ${app.status}` });
            return;
        }
        if (!declarationAccepted) {
            res.status(400).json({ message: 'You must accept the declaration confirming your information and documents are genuine.' });
            return;
        }

        const p = app.profile;
        const d = app.documents || {};
        const missing: string[] = [];
        if (!p.fullName) missing.push('Full Name');
        if (!p.avatar) missing.push('Profile Photograph');
        if (!p.dob) missing.push('Date of Birth');
        if (!p.phone) missing.push('Mobile Number');
        if (!p.address || !p.state || !p.district || !p.pinCode) missing.push('Complete Address (Address, State, District, PIN Code)');
        if (!p.experienceYears) missing.push('Professional Experience');
        if (!p.practiceAreas?.length) missing.push('Areas of Practice');
        if (!p.barCouncilName) missing.push('Current Bar Council');
        if (!p.barCouncilNumber) missing.push('Bar Council Enrollment Number');
        if (!p.bio) missing.push('Short Professional Introduction');
        if (!d.aadharCard?.filename) missing.push('Aadhaar Card');
        if (!d.panCard?.filename) missing.push('PAN Card');
        if (!d.barCouncilCert?.filename) missing.push('Advocate Enrollment Certificate');
        if (!d.barCouncilIdCard?.filename) missing.push('Bar Council Identity Card');

        if (missing.length > 0) {
            res.status(400).json({
                message: `Please complete all required fields and documents before submitting: ${missing.join(', ')}`
            });
            return;
        }

        const prevStatus = app.status;
        const isResubmit = prevStatus === 'CORRECTION_REQUIRED';
        const nextStatus: ApplicationStatus = isResubmit ? 'RESUBMITTED' : 'PENDING_REVIEW';

        app.declarationAccepted = true;
        app.status = nextStatus;
        if (isResubmit) {
            app.resubmittedAt = new Date();
        } else {
            app.submittedAt = new Date();
        }
        app.auditLog.push({
            action: isResubmit ? 'APPLICATION_RESUBMITTED' : 'APPLICATION_SUBMITTED',
            statusFrom: prevStatus,
            statusTo: nextStatus,
            actorId: user.userId,
            actorName: p.fullName,
            actorRole: 'lawyer',
            comments: isResubmit ? 'Lawyer resubmitted corrected application' : 'Lawyer submitted verification application',
            timestamp: new Date()
        });
        await app.save();

        user.verificationStatus = nextStatus;
        user.isApproved = false;
        user.applicationId = app.applicationId;
        await user.save();

        await createAdminNotification(
            isResubmit ? 'Lawyer Application Resubmitted' : 'New Lawyer Verification Application',
            `${p.fullName} (${app.applicationId}) submitted for verification.`,
            '/admin'
        );

        const subject = isResubmit
            ? `Vidhik AI - Corrected Application Resubmitted (${app.applicationId})`
            : `Vidhik AI - Application Submitted (${app.applicationId})`;
        const html = `
            <div style="font-family: sans-serif; padding: 20px; color: #18181b;">
                <h2>${isResubmit ? 'Application Resubmitted' : 'Application Submitted Successfully'}</h2>
                <p>Dear ${p.fullName},</p>
                <p>Your application has been successfully ${isResubmit ? 'resubmitted' : 'submitted'}. Our verification team will review your profile and documents. You will receive an email notification once the review is completed.</p>
                <div style="background: #f4f4f5; border-radius: 8px; padding: 14px; margin: 16px 0;">
                    <p style="margin: 4px 0;"><strong>Application ID:</strong> ${app.applicationId}</p>
                    <p style="margin: 4px 0;"><strong>Current Status:</strong> ${nextStatus}</p>
                </div>
                <p><a href="https://lawyer.vidhikai.com/lawyer/login" style="color: #18181b; font-weight: bold;">Sign in to Vidhik AI Advocate Portal</a></p>
            </div>
        `;
        await sendEmail(user.email, subject, html).catch(() => false);

        res.json({
            message: 'Your application has been successfully submitted. Our verification team will review your profile and documents. You will receive an email notification once the review is completed.',
            application: attachSignedDocUrls(app.toObject(), userId)
        });
    } catch (error: any) {
        console.error('[Verification] submitApplication error:', error);
        res.status(500).json({ message: error.message });
    }
};
