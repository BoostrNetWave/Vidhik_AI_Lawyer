import mongoose, { Document, Schema, Model } from 'mongoose';

export type ApplicationStatus =
    | 'DRAFT'
    | 'PENDING_REVIEW'
    | 'UNDER_REVIEW'
    | 'CORRECTION_REQUIRED'
    | 'RESUBMITTED'
    | 'APPROVED'
    | 'REJECTED';

export interface IDocumentMeta {
    filename: string;
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: Date;
}

export interface IDocumentHistoryItem extends IDocumentMeta {
    docType: 'aadharCard' | 'panCard' | 'barCouncilCert' | 'barCouncilIdCard' | 'profilePhoto';
    version: number;
    replacedAt?: Date;
}

export interface IAuditLogEntry {
    action: string;
    statusFrom: string;
    statusTo: string;
    actorId: string;
    actorName: string;
    actorRole: 'lawyer' | 'admin' | 'system';
    comments?: string;
    sections?: string[];
    timestamp: Date;
}

export interface ILawyerApplication extends Document {
    userId: string;
    userObjectId?: mongoose.Types.ObjectId;
    applicationId: string;
    status: ApplicationStatus;
    profile: {
        fullName: string;
        avatar: string;
        dob: string;
        gender: string;
        email: string;
        phone: string;
        address: string;
        state: string;
        district: string;
        pinCode: string;
        experienceYears: string;
        practiceAreas: string[];
        barCouncilName: string;
        barCouncilNumber: string;
        bio: string;
        aadharNumber: string;
        panNumber: string;
    };
    documents: {
        aadharCard?: IDocumentMeta;
        panCard?: IDocumentMeta;
        barCouncilCert?: IDocumentMeta;
        barCouncilIdCard?: IDocumentMeta;
    };
    documentHistory: IDocumentHistoryItem[];
    declarationAccepted: boolean;
    correctionRequest?: {
        sections: string[];
        message: string;
        requestedBy: string;
        requestedAt?: Date;
    };
    rejectionReason?: string;
    rejectedBy?: string;
    rejectedAt?: Date;
    approvedBy?: string;
    approvedAt?: Date;
    submittedAt?: Date;
    resubmittedAt?: Date;
    auditLog: IAuditLogEntry[];
    createdAt: Date;
    updatedAt: Date;
}

const docMetaSchema = new Schema({
    filename: { type: String, required: true },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now }
}, { _id: false });

const docHistorySchema = new Schema({
    docType: { type: String, required: true },
    filename: { type: String, required: true },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0 },
    version: { type: Number, default: 1 },
    uploadedAt: { type: Date, default: Date.now },
    replacedAt: { type: Date }
}, { _id: false });

const auditLogSchema = new Schema({
    action: { type: String, required: true },
    statusFrom: { type: String, default: '' },
    statusTo: { type: String, required: true },
    actorId: { type: String, default: '' },
    actorName: { type: String, default: '' },
    actorRole: { type: String, enum: ['lawyer', 'admin', 'system'], default: 'system' },
    comments: { type: String, default: '' },
    sections: { type: [String], default: [] },
    timestamp: { type: Date, default: Date.now }
}, { _id: false });

const lawyerApplicationSchema = new Schema({
    userId: { type: String, required: true, unique: true, index: true },
    userObjectId: { type: Schema.Types.ObjectId, ref: 'User' },
    applicationId: { type: String, required: true, unique: true, index: true },
    status: {
        type: String,
        enum: ['DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'RESUBMITTED', 'APPROVED', 'REJECTED'],
        default: 'DRAFT',
        index: true
    },
    profile: {
        fullName: { type: String, default: '' },
        avatar: { type: String, default: '' },
        dob: { type: String, default: '' },
        gender: { type: String, default: '' },
        email: { type: String, default: '', lowercase: true, trim: true },
        phone: { type: String, default: '', trim: true },
        address: { type: String, default: '' },
        state: { type: String, default: '' },
        district: { type: String, default: '' },
        pinCode: { type: String, default: '' },
        experienceYears: { type: String, default: '' },
        practiceAreas: { type: [String], default: [] },
        barCouncilName: { type: String, default: '' },
        barCouncilNumber: { type: String, default: '' },
        bio: { type: String, default: '' },
        aadharNumber: { type: String, default: '' },
        panNumber: { type: String, default: '' },
    },
    documents: {
        aadharCard: { type: docMetaSchema, default: undefined },
        panCard: { type: docMetaSchema, default: undefined },
        barCouncilCert: { type: docMetaSchema, default: undefined },
        barCouncilIdCard: { type: docMetaSchema, default: undefined },
    },
    documentHistory: { type: [docHistorySchema], default: [] },
    declarationAccepted: { type: Boolean, default: false },
    correctionRequest: {
        sections: { type: [String], default: [] },
        message: { type: String, default: '' },
        requestedBy: { type: String, default: '' },
        requestedAt: { type: Date }
    },
    rejectionReason: { type: String, default: '' },
    rejectedBy: { type: String, default: '' },
    rejectedAt: { type: Date },
    approvedBy: { type: String, default: '' },
    approvedAt: { type: Date },
    submittedAt: { type: Date },
    resubmittedAt: { type: Date },
    auditLog: { type: [auditLogSchema], default: [] }
}, {
    timestamps: true
});

const LawyerApplication: Model<ILawyerApplication> =
    mongoose.models.LawyerApplication ||
    mongoose.model<ILawyerApplication>('LawyerApplication', lawyerApplicationSchema);

export default LawyerApplication;
