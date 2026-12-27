import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ShieldCheck, User, FileText, CheckCircle2, Clock, AlertCircle, XCircle,
    Upload, Loader2, ExternalLink, ArrowRight, ArrowLeft, Lock, LogOut
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Button } from "../Components/ui/button";
import { Input } from "../Components/ui/input";
import { Label } from "../Components/ui/label";
import { Badge } from "../Components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../Components/ui/card";

const PRACTICE_OPTIONS = [
    "Corporate & Commercial",
    "Civil Litigation",
    "Criminal Defense",
    "Family & Matrimonial",
    "Intellectual Property",
    "Real Estate & Property",
    "Taxation & GST",
    "Labour & Employment",
    "NCLT & Insolvency",
    "Cyber & Technology Law"
];

const DOC_CONFIGS = [
    { key: "aadharCard", label: "Aadhaar Card *", desc: "Masked or full Aadhaar (PDF, JPG, JPEG, PNG — Max 5MB)", group: "Identity Documents" },
    { key: "panCard", label: "PAN Card *", desc: "Clear copy of PAN Card (PDF, JPG, JPEG, PNG — Max 5MB)", group: "Identity Documents" },
    { key: "barCouncilCert", label: "Advocate Enrollment Certificate *", desc: "Issued by State Bar Council (PDF, JPG, JPEG, PNG — Max 5MB)", group: "Professional Documents" },
    { key: "barCouncilIdCard", label: "Bar Council Identity Card *", desc: "Valid Bar Council ID or professional proof (PDF, JPG, JPEG, PNG — Max 5MB)", group: "Professional Documents" }
] as const;

export default function VerificationOnboardingPage() {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const { success, error } = useToast();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingKey, setUploadingKey] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const [application, setApplication] = useState<any>(null);
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [declarationAccepted, setDeclarationAccepted] = useState(false);

    const [profile, setProfile] = useState({
        fullName: "",
        avatar: "",
        dob: "",
        gender: "",
        email: "",
        phone: "",
        address: "",
        state: "",
        district: "",
        pinCode: "",
        experienceYears: "",
        practiceAreas: [] as string[],
        barCouncilName: "",
        barCouncilNumber: "",
        bio: "",
        aadharNumber: "",
        panNumber: ""
    });

    const fetchApplication = async () => {
        setLoading(true);
        try {
            const res = await api.get("/verification/application");
            const app = res.data?.application;
            if (app) {
                setApplication(app);
                setProfile({
                    fullName: app.profile?.fullName || "",
                    avatar: app.profile?.avatar || "",
                    dob: app.profile?.dob || "",
                    gender: app.profile?.gender || "",
                    email: app.profile?.email || "",
                    phone: app.profile?.phone || "",
                    address: app.profile?.address || "",
                    state: app.profile?.state || "",
                    district: app.profile?.district || "",
                    pinCode: app.profile?.pinCode || "",
                    experienceYears: app.profile?.experienceYears || "",
                    practiceAreas: Array.isArray(app.profile?.practiceAreas) ? app.profile.practiceAreas : [],
                    barCouncilName: app.profile?.barCouncilName || "",
                    barCouncilNumber: app.profile?.barCouncilNumber || "",
                    bio: app.profile?.bio || "",
                    aadharNumber: app.profile?.aadharNumber || "",
                    panNumber: app.profile?.panNumber || ""
                });
                setDeclarationAccepted(Boolean(app.declarationAccepted));
                if (app.status === "APPROVED" || res.data?.isApproved) {
                    navigate("/", { replace: true });
                }
            }
        } catch (err: any) {
            error(err.response?.data?.message || "Failed to load verification application.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplication();
    }, []);

    const status: string = application?.status || "DRAFT";
    const isCorrection = status === "CORRECTION_REQUIRED";
    const correctionSections: string[] = application?.correctionRequest?.sections || [];

    const canEditProfile = status === "DRAFT" || (
        isCorrection && (
            correctionSections.length === 0 ||
            correctionSections.some((s) => ["profile", "basic", "professional", "identity"].includes(s.toLowerCase()))
        )
    );

    const canEditDoc = (docKey: string) => {
        if (status === "DRAFT") return true;
        if (!isCorrection) return false;
        return correctionSections.length === 0 || correctionSections.includes(docKey) || correctionSections.includes("documents");
    };

    const resolveApiDocUrl = (signedUrl?: string) => {
        if (!signedUrl) return "";
        const base = api.defaults.baseURL || "/lawyer/api";
        return `${base}${signedUrl}`;
    };

    const resolveAvatarUrl = (avatar?: string) => {
        if (!avatar) return "";
        if (avatar.startsWith("http")) return avatar;
        const base = api.defaults.baseURL?.replace("/api", "") || "";
        return `${base}${avatar}`;
    };

    const handleSaveProfile = async (goNext = false) => {
        setSaving(true);
        try {
            const res = await api.put("/verification/profile", profile);
            if (res.data?.application) {
                setApplication(res.data.application);
            }
            success("Profile information saved.");
            if (goNext) setStep(2);
        } catch (err: any) {
            error(err.response?.data?.message || "Failed to save profile.");
        } finally {
            setSaving(false);
        }
    };

    const handleFileUpload = async (docType: string, file: File) => {
        if (file.size > 5 * 1024 * 1024) {
            error("File size exceeds 5MB maximum limit.");
            return;
        }
        setUploadingKey(docType);
        try {
            const fd = new FormData();
            fd.append("document", file);
            fd.append("docType", docType);
            const res = await api.post("/verification/upload-doc", fd, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data?.application) {
                setApplication(res.data.application);
                if (res.data.avatarUrl) {
                    setProfile((prev) => ({ ...prev, avatar: res.data.avatarUrl }));
                }
            }
            success("Document uploaded securely.");
        } catch (err: any) {
            error(err.response?.data?.message || "Document upload failed.");
        } finally {
            setUploadingKey(null);
        }
    };

    const handleSubmitApplication = async () => {
        if (!declarationAccepted) {
            error("Please accept the declaration confirming your information and documents are genuine.");
            return;
        }
        setSubmitting(true);
        try {
            const endpoint = isCorrection ? "/verification/resubmit" : "/verification/submit";
            const res = await api.post(endpoint, { declarationAccepted: true });
            if (res.data?.application) {
                setApplication(res.data.application);
            }
            success(res.data?.message || "Application submitted successfully!");
        } catch (err: any) {
            error(err.response?.data?.message || "Please complete all required fields and documents.");
        } finally {
            setSubmitting(false);
        }
    };

    const togglePracticeArea = (area: string) => {
        if (!canEditProfile) return;
        setProfile((prev) => {
            const exists = prev.practiceAreas.includes(area);
            return {
                ...prev,
                practiceAreas: exists
                    ? prev.practiceAreas.filter((a) => a !== area)
                    : [...prev.practiceAreas, area]
            };
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-zinc-50">
                <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
            </div>
        );
    }

    // Locked Status Screens for PENDING_REVIEW, UNDER_REVIEW, RESUBMITTED, REJECTED
    if (["PENDING_REVIEW", "UNDER_REVIEW", "RESUBMITTED", "REJECTED"].includes(status)) {
        const isRejected = status === "REJECTED";
        return (
            <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6">
                <div className="max-w-xl w-full bg-white border border-zinc-200 rounded-2xl shadow-sm p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Application ID</span>
                            <p className="font-mono font-bold text-sm text-zinc-900">{application?.applicationId}</p>
                        </div>
                        <Badge className={
                            isRejected
                                ? "bg-rose-100 text-rose-800 border-rose-200"
                                : "bg-amber-100 text-amber-800 border-amber-200"
                        }>
                            {status.replace("_", " ")}
                        </Badge>
                    </div>

                    <div className="text-center space-y-3 py-2">
                        <div className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center ${
                            isRejected ? "bg-rose-50 text-rose-600" : "bg-zinc-100 text-zinc-900"
                        }`}>
                            {isRejected ? <XCircle className="h-7 w-7" /> : <Clock className="h-7 w-7" />}
                        </div>
                        <h1 className="text-2xl font-bold text-zinc-900">
                            {isRejected
                                ? "Application Rejected"
                                : status === "UNDER_REVIEW"
                                ? "Application Under Review"
                                : status === "RESUBMITTED"
                                ? "Corrected Application Resubmitted"
                                : "Application Pending Verification"}
                        </h1>
                        <p className="text-sm text-zinc-600 leading-relaxed">
                            {isRejected
                                ? "Your advocate verification application has been permanently closed by the Vidhik AI compliance team."
                                : "Your application has been successfully submitted. Our verification team will review your profile and documents. You will receive an email notification once the review is completed."}
                        </p>
                    </div>

                    {isRejected && application?.rejectionReason && (
                        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                            <span className="font-bold uppercase tracking-wider block">Rejection Reason:</span>
                            <p>{application.rejectionReason}</p>
                            <p className="pt-2 text-rose-700">
                                For assistance, contact <a href="mailto:support@vidhikai.com" className="underline font-semibold">support@vidhikai.com</a>.
                            </p>
                        </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-zinc-100">
                        <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                            <Lock className="h-3.5 w-3.5" /> Dashboard access unlocks upon approval
                        </span>
                        <Button variant="outline" size="sm" onClick={() => { logout(); navigate("/login"); }} className="gap-1.5">
                            <LogOut className="h-3.5 w-3.5" /> Sign Out
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-50 py-10 px-4 sm:px-6">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Top Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
                    <div>
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="h-5 w-5 text-zinc-900" />
                            <h1 className="text-xl font-bold text-zinc-900">Advocate Registration &amp; KYC Verification</h1>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                            Application ID: <span className="font-mono font-semibold text-zinc-900">{application?.applicationId}</span> • Status:{" "}
                            <span className="font-semibold text-zinc-900">{status.replace("_", " ")}</span>
                        </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => { logout(); navigate("/login"); }} className="gap-1.5 w-fit">
                        <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </Button>
                </div>

                {/* Correction Request Alert */}
                {isCorrection && (
                    <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2">
                        <div className="flex items-center gap-2 font-bold text-sm">
                            <AlertCircle className="h-4 w-4 text-amber-700" />
                            Admin Correction Requested
                        </div>
                        <p className="text-xs leading-relaxed">{application?.correctionRequest?.message}</p>
                        {correctionSections.length > 0 && (
                            <p className="text-[11px] font-semibold">
                                Editable sections unlocked: {correctionSections.join(", ")}
                            </p>
                        )}
                    </div>
                )}

                {/* Stepper */}
                <div className="grid grid-cols-3 gap-3">
                    {[
                        { num: 1 as const, label: "1. Basic & Professional Profile", icon: User },
                        { num: 2 as const, label: "2. Document Upload", icon: FileText },
                        { num: 3 as const, label: "3. Final Review & Submit", icon: CheckCircle2 }
                    ].map((item) => (
                        <button
                            key={item.num}
                            type="button"
                            onClick={() => setStep(item.num)}
                            className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                                step === item.num
                                    ? "bg-zinc-900 text-white border-zinc-900 shadow-sm"
                                    : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400"
                            }`}
                        >
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="text-xs font-semibold truncate">{item.label}</span>
                        </button>
                    ))}
                </div>

                {/* STEP 1: BASIC & PROFESSIONAL PROFILE */}
                {step === 1 && (
                    <Card className="border-zinc-200">
                        <CardHeader>
                            <CardTitle className="text-lg">Basic &amp; Professional Profile Information</CardTitle>
                            <CardDescription>Complete all mandatory fields to proceed to document verification.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Profile Photo */}
                            <div className="flex items-center gap-5 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                                <div className="w-16 h-16 rounded-full overflow-hidden bg-zinc-200 flex items-center justify-center shrink-0">
                                    {profile.avatar ? (
                                        <img src={resolveAvatarUrl(profile.avatar)} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="h-7 w-7 text-zinc-500" />
                                    )}
                                </div>
                                <div className="space-y-1.5">
                                    <p className="text-xs font-bold text-zinc-900">Profile Photograph *</p>
                                    <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                        canEditProfile ? "bg-zinc-900 text-white cursor-pointer hover:bg-zinc-800" : "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                                    }`}>
                                        {uploadingKey === "profilePhoto" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                        {uploadingKey === "profilePhoto" ? "Uploading..." : "Upload Photo"}
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept=".jpg,.jpeg,.png"
                                            disabled={!canEditProfile || uploadingKey === "profilePhoto"}
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) handleFileUpload("profilePhoto", f);
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label>Full Name *</Label>
                                    <Input disabled={!canEditProfile} value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Date of Birth *</Label>
                                    <Input type="date" disabled={!canEditProfile} value={profile.dob} onChange={(e) => setProfile({ ...profile, dob: e.target.value })} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Gender (Optional)</Label>
                                    <select
                                        disabled={!canEditProfile}
                                        value={profile.gender}
                                        onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                                        className="w-full h-10 rounded-md border border-zinc-200 bg-white px-3 text-sm"
                                    >
                                        <option value="">Prefer not to say</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Email Address (Pre-filled)</Label>
                                    <Input disabled value={profile.email} className="bg-zinc-100" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Mobile Number *</Label>
                                    <Input disabled={!canEditProfile} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Professional Experience (Years) *</Label>
                                    <Input disabled={!canEditProfile} value={profile.experienceYears} onChange={(e) => setProfile({ ...profile, experienceYears: e.target.value })} placeholder="e.g. 6 Years" />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Complete Address *</Label>
                                <Input disabled={!canEditProfile} value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} placeholder="Chamber / Office street address" />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-1.5">
                                    <Label>State *</Label>
                                    <Input disabled={!canEditProfile} value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>District *</Label>
                                    <Input disabled={!canEditProfile} value={profile.district} onChange={(e) => setProfile({ ...profile, district: e.target.value })} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>PIN Code *</Label>
                                    <Input disabled={!canEditProfile} value={profile.pinCode} onChange={(e) => setProfile({ ...profile, pinCode: e.target.value })} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label>Current Bar Council *</Label>
                                    <Input disabled={!canEditProfile} value={profile.barCouncilName} onChange={(e) => setProfile({ ...profile, barCouncilName: e.target.value })} placeholder="e.g. Bar Council of Delhi" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Bar Council Enrollment Number *</Label>
                                    <Input disabled={!canEditProfile} value={profile.barCouncilNumber} onChange={(e) => setProfile({ ...profile, barCouncilNumber: e.target.value })} placeholder="e.g. D/1234/2018" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Aadhaar Number (Optional / Masked)</Label>
                                    <Input disabled={!canEditProfile} value={profile.aadharNumber} onChange={(e) => setProfile({ ...profile, aadharNumber: e.target.value })} placeholder="XXXX-XXXX-1234" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>PAN Number</Label>
                                    <Input disabled={!canEditProfile} value={profile.panNumber} onChange={(e) => setProfile({ ...profile, panNumber: e.target.value.toUpperCase() })} placeholder="ABCDE1234F" />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Areas of Practice *</Label>
                                <div className="flex flex-wrap gap-2">
                                    {PRACTICE_OPTIONS.map((area) => {
                                        const selected = profile.practiceAreas.includes(area);
                                        return (
                                            <button
                                                key={area}
                                                type="button"
                                                disabled={!canEditProfile}
                                                onClick={() => togglePracticeArea(area)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                                                    selected ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
                                                }`}
                                            >
                                                {area}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Short Professional Introduction *</Label>
                                <textarea
                                    rows={3}
                                    disabled={!canEditProfile}
                                    value={profile.bio}
                                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                                    placeholder="Briefly summarize your legal background, courts practiced in, and specializations..."
                                    className="w-full rounded-md border border-zinc-200 p-3 text-sm"
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="border-t pt-5 flex justify-end gap-3">
                            <Button variant="outline" onClick={() => handleSaveProfile(false)} disabled={saving || !canEditProfile}>
                                Save Draft
                            </Button>
                            <Button onClick={() => handleSaveProfile(true)} disabled={saving} className="bg-zinc-900 hover:bg-zinc-800 text-white gap-1.5">
                                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                                Save &amp; Continue <ArrowRight className="h-4 w-4" />
                            </Button>
                        </CardFooter>
                    </Card>
                )}

                {/* STEP 2: DOCUMENT UPLOAD & VERIFICATION */}
                {step === 2 && (
                    <Card className="border-zinc-200">
                        <CardHeader>
                            <CardTitle className="text-lg">Identity &amp; Professional Documents</CardTitle>
                            <CardDescription>
                                Accepted formats: PDF, JPG, JPEG, PNG • Maximum file size: 5MB per document. Documents are encrypted in storage and never exposed publicly.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {DOC_CONFIGS.map((doc) => {
                                    const uploaded = application?.documents?.[doc.key];
                                    const editable = canEditDoc(doc.key);
                                    const isUploading = uploadingKey === doc.key;
                                    return (
                                        <div key={doc.key} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{doc.group}</span>
                                                    <h4 className="text-sm font-bold text-zinc-900">{doc.label}</h4>
                                                    <p className="text-xs text-zinc-500 mt-0.5">{doc.desc}</p>
                                                </div>
                                                {uploaded ? (
                                                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">Uploaded</Badge>
                                                ) : (
                                                    <Badge variant="outline" className="text-[10px]">Required</Badge>
                                                )}
                                            </div>

                                            {uploaded?.originalName && (
                                                <p className="text-xs font-mono text-zinc-700 truncate bg-white px-2.5 py-1.5 rounded border border-zinc-200">
                                                    {uploaded.originalName}
                                                </p>
                                            )}

                                            <div className="flex items-center gap-2">
                                                <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                                    editable ? "bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer" : "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                                                }`}>
                                                    {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                                    {isUploading ? "Uploading..." : uploaded ? "Replace Document" : "Upload Document"}
                                                    <input
                                                        type="file"
                                                        className="hidden"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        disabled={!editable || isUploading}
                                                        onChange={(e) => {
                                                            const f = e.target.files?.[0];
                                                            if (f) handleFileUpload(doc.key, f);
                                                        }}
                                                    />
                                                </label>
                                                {uploaded?.signedUrl && (
                                                    <a
                                                        href={resolveApiDocUrl(uploaded.signedUrl)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 hover:underline ml-auto"
                                                    >
                                                        Preview <ExternalLink className="h-3 w-3" />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                        <CardFooter className="border-t pt-5 flex justify-between">
                            <Button variant="outline" onClick={() => setStep(1)} className="gap-1.5">
                                <ArrowLeft className="h-4 w-4" /> Back to Profile
                            </Button>
                            <Button onClick={() => setStep(3)} className="bg-zinc-900 hover:bg-zinc-800 text-white gap-1.5">
                                Final Review <ArrowRight className="h-4 w-4" />
                            </Button>
                        </CardFooter>
                    </Card>
                )}

                {/* STEP 3: FINAL REVIEW & APPLICATION SUBMISSION */}
                {step === 3 && (
                    <Card className="border-zinc-200">
                        <CardHeader>
                            <CardTitle className="text-lg">Final Review &amp; Application Submission</CardTitle>
                            <CardDescription>Verify all submitted details and documents before sending to the Vidhik AI compliance team.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-zinc-50 p-4 rounded-xl border border-zinc-200">
                                <div><span className="text-zinc-500 block">Full Name</span><strong>{profile.fullName || "Missing"}</strong></div>
                                <div><span className="text-zinc-500 block">Email &amp; Mobile</span><strong>{profile.email} • {profile.phone || "Missing"}</strong></div>
                                <div><span className="text-zinc-500 block">Address</span><strong>{profile.address}, {profile.district}, {profile.state} - {profile.pinCode}</strong></div>
                                <div><span className="text-zinc-500 block">Bar Council</span><strong>{profile.barCouncilName} ({profile.barCouncilNumber || "Missing"})</strong></div>
                                <div><span className="text-zinc-500 block">Experience</span><strong>{profile.experienceYears || "Missing"}</strong></div>
                                <div><span className="text-zinc-500 block">Practice Areas</span><strong>{profile.practiceAreas.join(", ") || "None selected"}</strong></div>
                            </div>

                            <div className="space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Attached Verification Documents</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                    {DOC_CONFIGS.map((doc) => {
                                        const up = application?.documents?.[doc.key];
                                        return (
                                            <div key={doc.key} className="flex items-center justify-between p-3 rounded-lg border border-zinc-200 bg-white">
                                                <span className="font-semibold text-zinc-900">{doc.label.replace(" *", "")}</span>
                                                {up ? (
                                                    <span className="text-emerald-700 font-semibold">Ready</span>
                                                ) : (
                                                    <span className="text-rose-600 font-semibold">Missing</span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <label className="flex items-start gap-2.5 p-4 rounded-xl border border-zinc-200 bg-zinc-50 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={declarationAccepted}
                                    onChange={(e) => setDeclarationAccepted(e.target.checked)}
                                    className="mt-1 rounded border-zinc-400 text-zinc-900"
                                />
                                <span className="text-xs text-zinc-700 leading-relaxed">
                                    I hereby declare that all personal, professional, Bar Council, and identity information and documents submitted in this application are true, genuine, and accurate. I understand that any false information will lead to permanent rejection.
                                </span>
                            </label>
                        </CardContent>
                        <CardFooter className="border-t pt-5 flex justify-between">
                            <Button variant="outline" onClick={() => setStep(2)} className="gap-1.5">
                                <ArrowLeft className="h-4 w-4" /> Back to Documents
                            </Button>
                            <Button
                                onClick={handleSubmitApplication}
                                disabled={submitting}
                                className="bg-zinc-900 hover:bg-zinc-800 text-white gap-2"
                            >
                                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                                {isCorrection ? "Resubmit for Verification" : "Submit for Verification"}
                            </Button>
                        </CardFooter>
                    </Card>
                )}
            </div>
        </div>
    );
}
