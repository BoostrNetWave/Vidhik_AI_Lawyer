import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User, { IUser } from '../models/User.js';
import { saveFileToGridFS } from '../utils/gridfsStorage.js';

export const getProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        let user = await User.findOne({ userId });

        if (!user) {
            res.status(404).json({ message: 'User profile not found' });
            return;
        }

        res.json(user);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const user = await User.findOneAndUpdate(
            { userId },
            { $set: req.body },
            { new: true }
        );
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        res.json(user);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const getPayouts = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const user = await User.findOne({ userId });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Returning bank & UPI info as payouts data
        res.json({
            bankName: user.bankName || '',
            accountNumber: user.accountNumber || '',
            ifsc: user.ifsc || '',
            upiId: user.upiId || ''
        });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const updatePayouts = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.body;
        const user = await User.findOneAndUpdate(
            { userId },
            {
                $set: {
                    bankName: req.body.bankName,
                    accountNumber: req.body.accountNumber,
                    ifsc: req.body.ifsc,
                    upiId: req.body.upiId
                }
            },
            { new: true, upsert: true }
        );
        res.json(user);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const uploadAvatar = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!req.file) {
            res.status(400).json({ message: 'No file uploaded' });
            return;
        }

        const { userId } = req.body;
        const avatarUrl = `/uploads/${req.file.filename}`;

        // Save to central MongoDB GridFS
        await saveFileToGridFS(req.file.filename, req.file.path, req.file.mimetype);

        // Update user with new avatar URL
        await User.findOneAndUpdate(
            { userId },
            { $set: { avatar: avatarUrl } },
            { upsert: true }
        );

        res.json({ avatarUrl });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const uploadDocument = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!req.file) {
            res.status(400).json({ message: 'No document file uploaded' });
            return;
        }

        const { userId, docType } = req.body;
        const allowedDocTypes = ['barCouncilCert', 'aadharCard', 'panCard', 'degreeCert'];
        if (!userId || !docType || !allowedDocTypes.includes(docType)) {
            res.status(400).json({ message: 'Invalid userId or document type' });
            return;
        }

        const docUrl = `/uploads/${req.file.filename}`;
        await saveFileToGridFS(req.file.filename, req.file.path, req.file.mimetype);

        const user = await User.findOneAndUpdate(
            { userId },
            { $set: { [`verificationDocuments.${docType}`]: docUrl } },
            { new: true }
        ).select('-password -verificationOTP -otpExpires');

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        res.json({ docType, url: docUrl, user });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const submitVerification = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, barCouncilNumber, aadharNumber, panNumber, bankName, accountNumber, ifsc, upiId } = req.body;
        if (!userId) {
            res.status(400).json({ message: 'userId is required' });
            return;
        }

        const user = await User.findOne({ userId });
        if (!user) {
            res.status(404).json({ message: 'Lawyer profile not found' });
            return;
        }

        if (barCouncilNumber !== undefined) user.barCouncilNumber = String(barCouncilNumber).trim();
        if (aadharNumber !== undefined) user.aadharNumber = String(aadharNumber).trim();
        if (panNumber !== undefined) user.panNumber = String(panNumber).trim();
        if (bankName !== undefined) user.bankName = String(bankName).trim();
        if (accountNumber !== undefined) user.accountNumber = String(accountNumber).trim();
        if (ifsc !== undefined) user.ifsc = String(ifsc).trim();
        if (upiId !== undefined) user.upiId = String(upiId).trim();

        const missing: string[] = [];
        if (!user.fullName?.trim()) missing.push('Full Name');
        if (!user.barCouncilNumber?.trim()) missing.push('Bar Council Enrollment Number');
        if (!user.aadharNumber?.trim()) missing.push('Aadhaar Number');
        if (!user.bankName?.trim()) missing.push('Bank Name');
        if (!user.accountNumber?.trim()) missing.push('Bank Account Number');
        if (!user.ifsc?.trim()) missing.push('IFSC Code');
        if (!user.upiId?.trim()) missing.push('UPI ID');
        if (!user.verificationDocuments?.barCouncilCert) missing.push('Bar Council Certificate');
        if (!user.verificationDocuments?.aadharCard) missing.push('Aadhaar Card Document');

        if (missing.length > 0) {
            res.status(400).json({
                message: `Please complete all required verification fields before submitting: ${missing.join(', ')}`
            });
            return;
        }

        user.verificationStatus = 'pending_review';
        user.isApproved = false;
        user.verificationNotes = '';
        await user.save();

        const sanitized = user.toObject();
        delete sanitized.password;
        delete sanitized.verificationOTP;
        delete sanitized.otpExpires;

        res.json({
            message: 'Verification profile submitted! Our compliance team will manually review your documents before listing your profile.',
            user: sanitized
        });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};



export const updatePassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword || newPassword.length < 6) {
            res.status(400).json({ message: 'Current password is required and new password must be at least 6 characters' });
            return;
        }

        const user = await User.findOne({ userId });
        if (!user || !user.password) {
            console.log("User not found or password missing for ID:", userId);
            res.status(404).json({ message: 'User not found or password not set' });
            return;
        }

        console.log("Input Current Password:", currentPassword);
        console.log("Stored Hash:", user.password);

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        console.log("Password Match Result:", isMatch);

        if (!isMatch) {
            res.status(400).json({ message: 'Incorrect current password' });
            return;
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await User.findOneAndUpdate(
            { userId },
            { $set: { password: hashedPassword } },
            { new: true }
        );

        res.json({ message: 'Password updated successfully' });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const getPublicLawyers = async (req: Request, res: Response): Promise<void> => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cache-Control');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        const lawyers = await User.find({
            role: 'lawyer',
            isApproved: true,
            isSuspended: { $ne: true }
        })
        .select('-password -verificationOTP -otpExpires')
        .sort({ rating: -1, createdAt: -1 });

        const enriched = lawyers.map(l => {
            const obj = l.toObject() as any;
            if (obj.avatar && !obj.avatar.startsWith('http')) {
                let filename = obj.avatar;
                if (filename.includes('/uploads/')) {
                    filename = filename.substring(filename.indexOf('/uploads/') + 9);
                } else if (filename.startsWith('/')) {
                    filename = filename.substring(1);
                }
                obj.avatar = `https://lawyer.vidhikai.com/lawyer/uploads/${filename}`;
            }
            return obj;
        });

        res.set('Cache-Control', 'no-store');
        res.json(enriched);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

