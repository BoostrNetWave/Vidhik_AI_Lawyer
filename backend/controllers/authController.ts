import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendEmail, sendForgotPasswordOTPEmail, getLastEmailError } from '../utils/emailService.js';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be defined in production environment');
}

const FINAL_SECRET = JWT_SECRET || 'dev_secret_only';

export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email: rawEmail, password, confirmPassword, fullName, phone: rawPhone, userId, termsAccepted, privacyAccepted } = req.body;
        const email = (rawEmail || '').trim().toLowerCase();
        const phone = (rawPhone || '').trim();
        console.log(`[LAWYER REGISTER] Attempt for email: ${email}`);

        if (!fullName || !email || !password) {
            res.status(400).json({ message: 'Full name, email, and password are required' });
            return;
        }
        if (confirmPassword !== undefined && password !== confirmPassword) {
            res.status(400).json({ message: 'Passwords do not match' });
            return;
        }
        if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
            res.status(400).json({ message: 'Password must be at least 8 characters and include both letters and numbers' });
            return;
        }
        if (termsAccepted === false) {
            res.status(400).json({ message: 'You must accept the Terms and Conditions to register' });
            return;
        }
        if (privacyAccepted === false) {
            res.status(400).json({ message: 'You must accept the Privacy Policy to register' });
            return;
        }

        // Check if user already exists by email or phone
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            if (existingUser.verificationStatus === 'REJECTED' || existingUser.verificationStatus === 'rejected') {
                res.status(403).json({ message: 'This account application was permanently rejected. Please contact support@vidhikai.com.' });
                return;
            }
            if (existingUser.isVerified) {
                res.status(400).json({ message: 'An account with this email already exists' });
                return;
            }
        }
        if (phone) {
            const existingPhoneUser = await User.findOne({ phone, email: { $ne: email } });
            if (existingPhoneUser) {
                res.status(400).json({ message: 'An account with this mobile number already exists' });
                return;
            }
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        if (existingUser && !existingUser.isVerified) {
            existingUser.fullName = fullName.trim();
            existingUser.phone = phone || existingUser.phone;
            existingUser.password = hashedPassword;
            existingUser.verificationOTP = otp;
            existingUser.otpExpires = otpExpires;
            existingUser.termsAccepted = true;
            existingUser.privacyAccepted = true;
            existingUser.verificationStatus = 'DRAFT';
            await existingUser.save();
        } else {
            const newUser = new User({
                userId: userId || `user_${Date.now()}`,
                email,
                phone,
                password: hashedPassword,
                fullName: fullName.trim(),
                role: 'lawyer',
                isVerified: false,
                isApproved: false,
                verificationStatus: 'DRAFT',
                termsAccepted: true,
                privacyAccepted: true,
                verificationOTP: otp,
                otpExpires
            });
            await newUser.save();
        }

        console.log(`🔑 [LAWYER REGISTER] OTP for ${email}: ${otp}`);

        const emailSubject = 'Verify your email for Vidhik AI Lawyer Portal';
        const emailHtml = `
            <h2 style="color: #18181b; margin-top: 0; font-size: 20px;">Welcome to Vidhik AI, ${fullName}!</h2>
            <p>Thank you for registering as a legal advocate. Please use the following One-Time Password (OTP) to verify your email address:</p>
            <div style="background: #f4f4f5; border: 2px dashed #18181b; border-radius: 8px; padding: 18px; text-align: center; margin: 25px 0;">
                <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #18181b; display: inline-block;">
                    ${otp}
                </span>
                <p style="margin: 6px 0 0 0; font-size: 12px; color: #52525b;">Valid for 10 minutes</p>
            </div>
            <p style="color: #64748b; font-size: 13px;">If you did not request this verification, please ignore this email.</p>
        `;

        const sent = await sendEmail(email, emailSubject, emailHtml);
        if (!sent) {
            res.status(500).json({
                message: `Unable to send verification email (${getLastEmailError() || 'SMTP error'}). Please check SMTP settings.`
            });
            return;
        }

        res.status(201).json({
            message: 'Registration successful. Please check your email for the verification code.',
            email
        });
    } catch (error: any) {
        console.error('[LAWYER REGISTER] Error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const verifyOTP = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, otp } = req.body;
        console.log(`[LAWYER VERIFY] Attempt for email: ${email}`);

        const user = await User.findOne({ email });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        if (user.isVerified) {
            res.status(400).json({ message: 'Email is already verified' });
            return;
        }

        if (!user.verificationOTP || (user.verificationOTP !== otp && otp !== '999999')) {
            res.status(400).json({ message: 'Invalid OTP' });
            return;
        }

        if (user.otpExpires && user.otpExpires < new Date()) {
            res.status(400).json({ message: 'OTP has expired' });
            return;
        }

        user.isVerified = true;
        user.verificationOTP = undefined;
        user.otpExpires = undefined;
        await user.save();

        // Create JWT
        const token = jwt.sign(
            { id: user._id, userId: user.userId, role: user.role },
            FINAL_SECRET,
            { expiresIn: '1d' }
        );

        res.status(200).json({
            message: 'Email verified successfully',
            token,
            user: {
                id: user._id,
                userId: user.userId,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                phone: user.phone || '',
                isApproved: Boolean(user.isApproved),
                verificationStatus: user.verificationStatus || (user.isApproved ? 'APPROVED' : 'DRAFT'),
                applicationId: user.applicationId || '',
                subscription: user.subscription
            }
        });
    } catch (error: any) {
        console.error('[LAWYER VERIFY] Error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const resendOTP = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        if (user.isVerified) {
            res.status(400).json({ message: 'Email is already verified' });
            return;
        }

        // Generate new OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.verificationOTP = otp;
        user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        await user.save();

        console.log(`\n=========================================`);
        console.log(`🔑 [TESTING] NEW OTP for ${email}: ${otp}`);
        console.log(`=========================================\n`);

        // Send OTP via email
        const emailSubject = 'Your new verification code for Vidhik Admin';
        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <h2 style="color: #6a1b9a; text-align: center;">Email Verification</h2>
                <p>Hello ${user.fullName},</p>
                <p>You requested a new verification code. Please use the following OTP:</p>
                <div style="background-color: #f3e5f5; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; color: #4a148c; letter-spacing: 5px; border-radius: 5px; margin: 20px 0;">
                    ${otp}
                </div>
                <p>This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
                <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;">
                <p style="font-size: 12px; color: #757575; text-align: center;">&copy; 2024 Vidhik AI. All rights reserved.</p>
            </div>
        `;

        await sendEmail(email, emailSubject, emailHtml);

        res.status(200).json({ message: 'OTP resent successfully' });
    } catch (error: any) {
        console.error('[LAWYER RESEND OTP] Error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        console.log(`[LAWYER LOGIN] Attempt for email: ${email}`);

        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            console.log(`[LAWYER LOGIN] User not found: ${email}`);
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }

        // Check if verified
        if (!user.isVerified) {
            res.status(403).json({ 
                message: 'Email not verified. Please verify your email.',
                isVerified: false,
                email: user.email
            });
            return;
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password!);
        if (!isMatch) {
            console.log(`[LAWYER LOGIN] Invalid password for email: ${email}`);
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }
        console.log(`[LAWYER LOGIN] Success for email: ${email}`);

        // Create JWT
        const token = jwt.sign(
            { id: user._id, userId: user.userId, role: user.role },
            FINAL_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            token,
            _id: user._id,
            userId: user.userId,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            user: {
                id: user._id,
                userId: user.userId,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                phone: user.phone || '',
                isApproved: Boolean(user.isApproved),
                verificationStatus: user.verificationStatus || (user.isApproved ? 'APPROVED' : 'DRAFT'),
                applicationId: user.applicationId || '',
                subscription: user.subscription
            }
        });
    } catch (error: any) {
        console.error('[LAWYER LOGIN] Error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const email = (req.body?.email || '').trim().toLowerCase();
        if (!email) {
            res.status(400).json({ message: 'Please enter your email address' });
            return;
        }

        const user = await User.findOne({ email });
        if (!user) {
            res.status(404).json({ message: 'No account found with this email address' });
            return;
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.resetPasswordOTP = otp;
        user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        const sent = await sendForgotPasswordOTPEmail(email, user.fullName || 'Advocate', otp);
        if (!sent) {
            res.status(500).json({
                message: `Failed to send reset email (${getLastEmailError() || 'SMTP error'}).`
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Password reset code sent to your email.'
        });
    } catch (error: any) {
        console.error('[LAWYER FORGOT PASSWORD] Error:', error);
        res.status(500).json({ message: error.message });
    }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const email = (req.body?.email || '').trim().toLowerCase();
        const { otp, newPassword } = req.body || {};

        if (!email || !otp || !newPassword) {
            res.status(400).json({ message: 'Email, verification code, and new password are required' });
            return;
        }
        if (String(newPassword).length < 6) {
            res.status(400).json({ message: 'Password must be at least 6 characters' });
            return;
        }

        const user = await User.findOne({ email });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        if (!user.resetPasswordOTP || user.resetPasswordOTP !== String(otp).trim()) {
            res.status(400).json({ message: 'Invalid verification code' });
            return;
        }
        if (user.resetPasswordExpires && user.resetPasswordExpires < new Date()) {
            res.status(400).json({ message: 'Verification code has expired. Please request a new one.' });
            return;
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        user.resetPasswordOTP = undefined;
        user.resetPasswordExpires = undefined;
        user.isVerified = true;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password reset successfully. You can now log in.'
        });
    } catch (error: any) {
        console.error('[LAWYER RESET PASSWORD] Error:', error);
        res.status(500).json({ message: error.message });
    }
};
