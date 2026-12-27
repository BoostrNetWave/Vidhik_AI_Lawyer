import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IUser extends Document {
    userId: string;
    email: string;
    password?: string;
    role: 'admin' | 'user' | 'lawyer';
    fullName: string;
    title: string;
    expertise: string;
    hourlyRate: number;
    bio: string;
    avatar: string;
    bankName: string;
    accountNumber: string;
    ifsc: string;
    upiId?: string;
    barCouncilNumber?: string;
    aadharNumber?: string;
    panNumber?: string;
    verificationDocuments?: {
        barCouncilCert?: string;
        aadharCard?: string;
        panCard?: string;
        degreeCert?: string;
    };
    verificationStatus?: 'unsubmitted' | 'pending_review' | 'verified' | 'rejected' | 'DRAFT' | 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'CORRECTION_REQUIRED' | 'RESUBMITTED' | 'APPROVED' | 'REJECTED';
    verificationNotes?: string;
    verifiedAt?: Date;
    termsAccepted?: boolean;
    privacyAccepted?: boolean;
    phone?: string;
    mobileVerified?: boolean;
    applicationId?: string;
    resetPasswordOTP?: string;
    resetPasswordExpires?: Date;
    // New Lawyer Specific Fields
    practiceAreas: string[];
    languages: string[];
    workStatus: string;
    education: { degree: string; school: string; year: string }[];
    memberships: string[];
    location: string;
    experience: string;
    rating: number;
    reviews: number;
    isVerified: boolean;
    isApproved: boolean;
    verificationOTP?: string;
    otpExpires?: Date;
    subscription?: string;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema: Schema = new Schema({
    // Identification & Auth
    userId: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['admin', 'user', 'lawyer'],
        default: 'admin'
    },
    isApproved: {
        type: Boolean,
        default: false
    },
    // Profile Information
    fullName: { type: String, default: "" },
    title: { type: String, default: "" },
    expertise: { type: String, default: "" },
    hourlyRate: { type: Number, default: 0 },
    bio: { type: String, default: "" },
    avatar: { type: String, default: "" },
    // Payment / Payout Information
    bankName: { type: String, default: "" },
    accountNumber: { type: String, default: "" },
    ifsc: { type: String, default: "" },
    upiId: { type: String, default: "" },
    // Lawyer KYC & Verification Documents
    barCouncilNumber: { type: String, default: "" },
    aadharNumber: { type: String, default: "" },
    panNumber: { type: String, default: "" },
    verificationDocuments: {
        barCouncilCert: { type: String, default: "" },
        aadharCard: { type: String, default: "" },
        panCard: { type: String, default: "" },
        degreeCert: { type: String, default: "" },
    },
    verificationStatus: {
        type: String,
        enum: ['unsubmitted', 'pending_review', 'verified', 'rejected', 'DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'RESUBMITTED', 'APPROVED', 'REJECTED'],
        default: 'DRAFT'
    },
    verificationNotes: { type: String, default: "" },
    verifiedAt: { type: Date, default: null },
    termsAccepted: { type: Boolean, default: false },
    privacyAccepted: { type: Boolean, default: false },
    phone: { type: String, default: "" },
    mobileVerified: { type: Boolean, default: false },
    applicationId: { type: String, default: "" },
    // Lawyer Specific Details
    practiceAreas: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    workStatus: { type: String, default: "Available for Consultations" },
    education: [{
        degree: String,
        school: String,
        year: String
    }],
    memberships: { type: [String], default: [] },
    location: { type: String, default: "" },
    experience: { type: String, default: "" },
    rating: { type: Number, default: 0 },
    reviews: { type: Number, default: 0 },
    isVerified: {
        type: Boolean,
        default: false
    },
    verificationOTP: {
        type: String
    },
    otpExpires: {
        type: Date
    },
    resetPasswordOTP: {
        type: String
    },
    resetPasswordExpires: {
        type: Date
    },
    subscription: {
        type: String,
        default: "Free"
    }
}, {
    timestamps: true
});

const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);

export default User;
