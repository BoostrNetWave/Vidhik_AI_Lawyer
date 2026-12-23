import React, { useState, useRef, useEffect } from "react";
import { Camera, User, CreditCard, Save, Loader2, Award, BookOpen, MapPin, Globe, Briefcase, Star, Trash2, Plus, Zap, ArrowRight, ShieldCheck, FileText, Upload, CheckCircle2, AlertCircle, Clock, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../Components/ui/card";
import { Button } from "../Components/ui/button";
import { Input } from "../Components/ui/input";
import { Label } from "../Components/ui/label";
import { Badge } from "../Components/ui/badge";
import { Separator } from "../Components/ui/separator";
import { cn } from "../lib/utils";

interface ProfileFields {
  fullName: string;
  title: string;
  expertise: string;
  hourlyRate: string | number;
  bio: string;
  avatar?: string;
  practiceAreas: string[];
  languages: string[];
  workStatus: string;
  education: { degree: string; school: string; year: string }[];
  memberships: string[];
  location: string;
  experience: string;
  rating: number;
  reviews: number;
  barCouncilNumber?: string;
  aadharNumber?: string;
  panNumber?: string;
  verificationDocuments?: {
    barCouncilCert?: string;
    aadharCard?: string;
    panCard?: string;
    degreeCert?: string;
  };
  verificationStatus?: 'unsubmitted' | 'pending_review' | 'verified' | 'rejected';
  verificationNotes?: string;
  isApproved?: boolean;
}

interface PaymentFields {
  bankName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error } = useToast();
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"basic" | "professional" | "credentials" | "payouts" | "verification" | "subscription">("basic");
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [submittingVerification, setSubmittingVerification] = useState<boolean>(false);
  const [subData, setSubData] = useState<any>(null);
  const [loadingSub, setLoadingSub] = useState<boolean>(false);

  useEffect(() => {
    if (activeTab === "subscription" && !subData && user?.userId) {
      const fetchSub = async () => {
        setLoadingSub(true);
        try {
          const res = await api.get("/dashboard/subscription");
          if (res.data && res.data.success) {
            setSubData(res.data.data);
          }
        } catch (err) {
          console.error("Failed to fetch profile subscription details:", err);
          error("Failed to load subscription details.");
        } finally {
          setLoadingSub(false);
        }
      };
      fetchSub();
    }
  }, [activeTab, subData, user?.userId]);

  // Profile Info State
  const [profileFields, setProfileFields] = useState<ProfileFields>({
    fullName: user?.fullName || "",
    title: "",
    expertise: "",
    hourlyRate: "",
    bio: "",
    practiceAreas: [],
    languages: [],
    workStatus: "Available for Consultations",
    education: [],
    memberships: [],
    location: "",
    experience: "",
    rating: 0,
    reviews: 0
  });

  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  // Payment Info State
  const [paymentFields, setPaymentFields] = useState<PaymentFields>({
    bankName: "",
    accountNumber: "",
    ifsc: "",
    upiId: "",
  });

  const userId = user?.userId;

  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const demoProfile = {
          fullName: user?.fullName || "Adv. Rajesh Kumar",
          title: "Corporate Law Expert",
          expertise: "Corporate Law",
          hourlyRate: 2500,
          bio: "Expert in Corporate Law with over 15 years of experience in handling complex mergers, acquisitions, and regulatory compliance. Have successfully represented Fortune 500 companies in high-stakes legal matters. Committed to providing strategic and results-driven legal counsel.",
          avatar: "/favicon.svg",
          practiceAreas: ["Mergers & Acquisitions", "Contract Negotiation", "Regulatory Compliance", "Intellectual Property Strategy", "Corporate Governance", "Risk Management"],
          languages: ["English", "Hindi", "Punjabi"],
          workStatus: "Available for Consultations",
          education: [
            { degree: "LL.M. in Corporate Law", school: "National Law School of India University", year: "2010" },
            { degree: "LL.B.", school: "Faculty of Law, University of Delhi", year: "2008" }
          ],
          memberships: ["Bar Council of Delhi", "Supreme Court Bar Association", "International Bar Association"],
          location: "New Delhi, India",
          experience: "15+ Years",
          rating: 4.9,
          reviews: 124
        };

        const demoPayment = {
          bankName: "National Bank",
          accountNumber: "****4582",
          ifsc: "NB0000123"
        };

        const [profileRes, paymentRes] = await Promise.all([
          api.get(`/profile/${userId}`).catch(() => ({ data: demoProfile })),
          api.get(`/payouts/${userId}`).catch(() => ({ data: demoPayment })),
        ]);

        if (profileRes.data) {
          setProfileFields({ ...demoProfile, ...profileRes.data });
          if (profileRes.data.avatar) {
            const avatarUrl = profileRes.data.avatar.startsWith('http')
              ? profileRes.data.avatar
              : `${api.defaults.baseURL?.replace('/api', '')}${profileRes.data.avatar}`;
            setAvatar(avatarUrl);
          } else {
            setAvatar("/favicon.svg");
          }
        }

        if (paymentRes.data) {
          setPaymentFields(paymentRes.data);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        error("Using pre-filled data for profile creation.");
      } finally {
        setLoading(false);
      }
    };
    if (userId) fetchData();
  }, [userId]);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setProfileFields({ ...profileFields, [e.target.name]: e.target.value });
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 2 * 1024 * 1024) {
        error("Image is too large. (Max 2MB)");
        return;
      }
      setAvatarFile(file);
      setAvatar(URL.createObjectURL(file));
    }
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      let avatarUrl = profileFields.avatar;
      if (avatarFile) {
        const formData = new FormData();
        formData.append('avatar', avatarFile);
        formData.append('userId', userId || '');
        const uploadRes = await api.post('/profile/upload-avatar', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        avatarUrl = uploadRes.data.avatarUrl;
      }

      const res = await api.put(`/profile/${userId}`, { ...profileFields, avatar: avatarUrl });
      setProfileFields(res.data);
      setAvatarFile(null);
      success("Profile updated successfully!");
    } catch (err) {
      console.error(err);
      error("Failed to save profile changes.");
    } finally {
      setSaving(false);
    }
  };

  const resolveDocUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const base = api.defaults.baseURL?.replace('/api', '') || '';
    return `${base}${url}`;
  };

  const handleDocumentUpload = async (docType: 'barCouncilCert' | 'aadharCard' | 'panCard' | 'degreeCert', file: File) => {
    if (!userId) return;
    if (file.size > 5 * 1024 * 1024) {
      error("File is too large. Maximum size is 5MB.");
      return;
    }
    setUploadingDoc(docType);
    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('userId', userId);
      formData.append('docType', docType);
      const res = await api.post('/profile/upload-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setProfileFields(prev => ({
        ...prev,
        verificationDocuments: {
          ...(prev.verificationDocuments || {}),
          [docType]: res.data.url
        }
      }));
      success("Document uploaded successfully!");
    } catch (err: any) {
      error(err.response?.data?.message || "Failed to upload document.");
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleSubmitVerification = async () => {
    if (!userId) return;
    setSubmittingVerification(true);
    try {
      // Save profile fields first so barCouncilNumber, aadharNumber, etc. are persisted
      const res = await api.post('/profile/submit-verification', {
        userId,
        barCouncilNumber: profileFields.barCouncilNumber,
        aadharNumber: profileFields.aadharNumber,
        panNumber: profileFields.panNumber,
        bankName: paymentFields.bankName,
        accountNumber: paymentFields.accountNumber,
        ifsc: paymentFields.ifsc,
        upiId: paymentFields.upiId
      });
      if (res.data?.user) {
        setProfileFields(prev => ({ ...prev, ...res.data.user }));
      }
      success(res.data?.message || "Profile submitted for manual verification!");
    } catch (err: any) {
      error(err.response?.data?.message || "Please complete all required KYC and bank/UPI fields.");
    } finally {
      setSubmittingVerification(false);
    }
  };

  const savePayment = async () => {
    setSaving(true);
    try {
      const res = await api.post(`/payouts`, { ...paymentFields, userId });
      setPaymentFields(res.data);
      success("Payment information updated!");
    } catch (err) {
      console.error(err);
      error("Error saving payment details.");
    } finally {
      setSaving(false);
    }
  };

  const addEducation = () => {
    setProfileFields({
      ...profileFields,
      education: [...profileFields.education, { degree: "", school: "", year: "" }]
    });
  };

  const removeEducation = (index: number) => {
    const newEdu = [...profileFields.education];
    newEdu.splice(index, 1);
    setProfileFields({ ...profileFields, education: newEdu });
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const NavItem = ({ id, label, icon: Icon }: { id: typeof activeTab, label: string, icon: any }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={cn(
        "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all rounded-lg w-full text-left mb-1",
        activeTab === id 
            ? "bg-primary/10 text-primary/90 shadow-sm ring-1 ring-primary/30" 
            : "text-slate-600 hover:bg-slate-50 hover:text-primary"
      )}
    >
      <Icon className={cn("w-4 h-4", activeTab === id ? "text-primary" : "text-slate-400")} />
      {label}
    </button>
  );

  return (
    <div className="flex flex-col flex-1 min-h-screen bg-slate-50/50">
      <header className="px-4 sm:px-8 py-4 sm:py-5 border-b bg-white/80 backdrop-blur-md sticky top-0 z-30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Professional Profile</h1>
          <p className="text-xs text-slate-500 font-medium">Configure your public lawyer appearance and billing details</p>
        </div>
        <Button onClick={activeTab === 'payouts' ? savePayment : saveProfile} disabled={saving} className="bg-primary hover:bg-primary/90 shadow-primary/10 shadow-lg px-8 w-fit">
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save Changes
        </Button>
      </header>

      <div className="flex-1 p-4 sm:p-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8">
          {/* Sidebar Nav */}
          <aside className="w-full md:w-64 flex-shrink-0 space-y-6">
            <Card className="overflow-hidden">
                <CardContent className="p-0">
                    <div className="p-6 text-center border-b bg-gradient-to-br from-primary/5 to-white">
                        <div className="relative inline-block group mx-auto mb-4">
                            <div className="w-20 h-20 rounded-full border-2 border-white shadow-md overflow-hidden bg-slate-100 ring-2 ring-primary/20">
                                {avatar ? (
                                    <img src={avatar} className="w-full h-full object-cover" alt="Profile" />
                                ) : (
                                    <User className="w-full h-full p-4 text-slate-300" />
                                )}
                            </div>
                            <button 
                                onClick={() => avatarRef.current?.click()}
                                className="absolute bottom-0 right-0 p-1.5 bg-primary text-white rounded-full shadow-lg hover:bg-primary/90 transition-transform hover:scale-110 border-2 border-white"
                            >
                                <Camera className="w-3.5 h-3.5" />
                            </button>
                            <input type="file" ref={avatarRef} className="hidden" onChange={handleAvatarChange} accept="image/*" />
                        </div>
                        <h2 className="font-bold text-slate-900 truncate">{profileFields.fullName || "Your Name"}</h2>
                        <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest mt-1">{profileFields.title || "Legal Professional"}</p>
                        <div className="mt-2.5 flex justify-center">
                            {profileFields.isApproved ? (
                                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">Verified Advocate</Badge>
                            ) : profileFields.verificationStatus === 'pending_review' ? (
                                <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">Pending Admin Review</Badge>
                            ) : profileFields.verificationStatus === 'rejected' ? (
                                <Badge className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">Verification Rejected</Badge>
                            ) : (
                                <Badge className="bg-zinc-100 text-zinc-700 border border-zinc-200 text-[10px] font-bold">KYC Required</Badge>
                            )}
                        </div>
                    </div>
                    <nav className="p-3">
                        <NavItem id="basic" label="Personal Details" icon={User} />
                        <NavItem id="professional" label="Expertise & Areas" icon={Briefcase} />
                        <NavItem id="credentials" label="Education & Credits" icon={Award} />
                        <NavItem id="payouts" label="Bank & UPI Details" icon={CreditCard} />
                        <NavItem id="verification" label="KYC & Verification" icon={ShieldCheck} />
                        <NavItem id="subscription" label="Chamber Plan" icon={Zap} />
                    </nav>
                </CardContent>
            </Card>

            <Card className="bg-primary border-none text-white overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                        <Star className="w-4 h-4 fill-primary text-muted-foreground" />
                        <span className="text-sm font-bold">Public Rating</span>
                    </div>
                    <div className="text-3xl font-extrabold mb-1">{profileFields.rating || "0.0"}</div>
                    <p className="text-primary-foreground/70 text-[10px] font-bold uppercase tracking-widest">Based on {profileFields.reviews || 0} client reviews</p>
                </CardContent>
            </Card>
          </aside>

          {/* Form Content */}
          <div className="flex-1 space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            {activeTab === "basic" && (
                <Card>
                    <CardHeader>
                        <CardTitle>Personal Information</CardTitle>
                        <CardDescription>Setup your core profile details for client search results.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="fullName">Full Name</Label>
                                <Input id="fullName" name="fullName" value={profileFields.fullName} onChange={handleProfileChange} placeholder="Adv. Rajesh Kumar" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="title">Professional Title</Label>
                                <Input id="title" name="title" value={profileFields.title} onChange={handleProfileChange} placeholder="Senior Corporate Advocate" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="location">Base Location</Label>
                                <div className="relative">
                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <Input id="location" name="location" className="pl-10" value={profileFields.location} onChange={handleProfileChange} placeholder="New Delhi, India" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="workStatus">Availability Status</Label>
                                <Input id="workStatus" name="workStatus" value={profileFields.workStatus} onChange={handleProfileChange} placeholder="Available for Consultations" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="bio">Professional Statement</Label>
                            <textarea 
                                id="bio" 
                                name="bio" 
                                value={profileFields.bio} 
                                onChange={handleProfileChange} 
                                rows={5}
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 min-h-[120px] resize-none"
                                placeholder="Describe your legal journey and core value proposition..."
                            />
                        </div>
                    </CardContent>
                </Card>
            )}

            {activeTab === "professional" && (
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Core Expertise & Practices</CardTitle>
                            <CardDescription>Select the specializations you want to be ranked for.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="expertise">Primary Field</Label>
                                    <Input id="expertise" name="expertise" value={profileFields.expertise} onChange={handleProfileChange} placeholder="e.g. Criminal Law" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="experience">Years of Experience</Label>
                                    <Input id="experience" name="experience" value={profileFields.experience} onChange={handleProfileChange} placeholder="e.g. 15+ Years" />
                                </div>
                            </div>
                            <Separator />
                            <div className="space-y-2">
                                <Label>Specific Practice Areas (Comma separated)</Label>
                                <Input 
                                    value={profileFields.practiceAreas.join(", ")} 
                                    onChange={(e) => setProfileFields({ ...profileFields, practiceAreas: e.target.value.split(",").map(a => a.trim()) })}
                                    placeholder="Mergers & Acquisitions, Risk Management, etc."
                                />
                                <div className="flex flex-wrap gap-2 mt-3">
                                    {profileFields.practiceAreas.map((area, i) => area && (
                                        <Badge key={i} variant="secondary" className="px-2 py-1 bg-primary/10 text-primary/90 border-primary/20 uppercase text-[10px] font-black tracking-wider">
                                            {area}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Billing & Engagement</CardTitle>
                            <CardDescription>Manage how much you charge for virtual consultations.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="hourlyRate">Consultation Fee (₹ per session)</Label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                                        <Input id="hourlyRate" name="hourlyRate" type="number" className="pl-8" value={profileFields.hourlyRate} onChange={handleProfileChange} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Languages Spoken</Label>
                                    <Input 
                                        value={profileFields.languages.join(", ")} 
                                        onChange={(e) => setProfileFields({ ...profileFields, languages: e.target.value.split(",").map(l => l.trim()) })}
                                        placeholder="English, Hindi, etc."
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {activeTab === "credentials" && (
                <div className="space-y-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between border-b pb-4 mb-4">
                            <div>
                                <CardTitle>Academic Credentials</CardTitle>
                                <CardDescription>Your educational background verifies your expertise.</CardDescription>
                            </div>
                            <Button variant="outline" size="sm" onClick={addEducation} className="gap-2">
                                <Plus className="w-4 h-4" /> Add Degree
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-4">
                            {profileFields.education.length === 0 && (
                                <div className="text-center py-8 text-slate-400">
                                    <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-20" />
                                    <p className="text-sm">No education records added yet.</p>
                                </div>
                            )}
                            {profileFields.education.map((edu, idx) => (
                                <div key={idx} className="p-4 rounded-xl border bg-slate-50/30 space-y-4 relative group">
                                    <button 
                                        onClick={() => removeEducation(idx)}
                                        className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-primary transition-colors opacity-0 group-hover:opacity-100"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-1">
                                            <Label className="text-[10px] uppercase text-slate-400">Degree / Qualification</Label>
                                            <Input 
                                                value={edu.degree} 
                                                onChange={(e) => {
                                                    const newE = [...profileFields.education];
                                                    newE[idx].degree = e.target.value;
                                                    setProfileFields({ ...profileFields, education: newE });
                                                }}
                                                className="bg-white"
                                                placeholder="e.g. LL.M in Criminal Law"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] uppercase text-slate-400">Institution / University</Label>
                                            <Input 
                                                value={edu.school} 
                                                onChange={(e) => {
                                                    const newE = [...profileFields.education];
                                                    newE[idx].school = e.target.value;
                                                    setProfileFields({ ...profileFields, education: newE });
                                                }}
                                                className="bg-white"
                                                placeholder="e.g. Harvard Law School"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] uppercase text-slate-400">Year</Label>
                                            <Input 
                                                value={edu.year} 
                                                onChange={(e) => {
                                                    const newE = [...profileFields.education];
                                                    newE[idx].year = e.target.value;
                                                    setProfileFields({ ...profileFields, education: newE });
                                                }}
                                                className="bg-white"
                                                placeholder="2015"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Professional Memberships</CardTitle>
                            <CardDescription>Verified associations and bar council registrations.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Label>Bar Councils & Organizations (Comma separated)</Label>
                            <Input 
                                value={profileFields.memberships.join(", ")} 
                                onChange={(e) => setProfileFields({ ...profileFields, memberships: e.target.value.split(",").map(m => m.trim()) })}
                                placeholder="Supreme Court Bar Association, Delhi High Court Bar..."
                            />
                            <div className="flex flex-wrap gap-2 mt-2">
                                {profileFields.memberships.map((m, i) => m && (
                                    <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-xs font-bold">
                                        <Globe className="w-3 h-3" />
                                        {m}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {activeTab === "payouts" && (
                <Card>
                    <CardHeader>
                        <CardTitle>Bank Account Configuration</CardTitle>
                        <CardDescription>Your monthly earnings will be deposited into this account.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 flex items-start gap-4 mb-2">
                            <div className="p-2 bg-primary rounded-lg">
                                <CreditCard className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-primary">Highly Secure Payouts</h4>
                                <p className="text-xs text-primary/90 mt-1 leading-relaxed">Financial data is encrypted and handled via secure banking protocols. Payouts are settlements for virtual consulting sessions.</p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="bankName">Verified Bank Name</Label>
                                <Input id="bankName" name="bankName" value={paymentFields.bankName} onChange={(e) => setPaymentFields({ ...paymentFields, [e.target.name]: e.target.value })} placeholder="e.g. HDFC Bank" />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="accountNumber">Account Number</Label>
                                    <Input id="accountNumber" name="accountNumber" value={paymentFields.accountNumber} onChange={(e) => setPaymentFields({ ...paymentFields, [e.target.name]: e.target.value })} placeholder="0000 0000 0000" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="ifsc">IFSC / Routing Code</Label>
                                    <Input id="ifsc" name="ifsc" value={paymentFields.ifsc} onChange={(e) => setPaymentFields({ ...paymentFields, [e.target.name]: e.target.value })} placeholder="HDFC0001234" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="upiId">Verified UPI ID (Required for Payouts & KYC)</Label>
                                <Input id="upiId" name="upiId" value={paymentFields.upiId || ''} onChange={(e) => setPaymentFields({ ...paymentFields, [e.target.name]: e.target.value })} placeholder="e.g. advocate@okicici" />
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="border-t bg-slate-50/50 pt-6">
                        <Button onClick={savePayment} disabled={saving} className="ml-auto bg-zinc-900 hover:bg-zinc-800 text-white shadow-lg">
                            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Save Bank & UPI Details"}
                        </Button>
                    </CardFooter>
                </Card>
            )}

            {activeTab === "verification" && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-zinc-900" />
                            Advocate KYC & Legal Document Verification
                        </CardTitle>
                        <CardDescription>
                            Your profile will only be listed to clients after manual verification of your Bar Council enrollment, Aadhaar card, and Bank/UPI details by our compliance team.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Status Banner */}
                        {profileFields.isApproved ? (
                            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-bold text-emerald-900">Profile Verified & Live</h4>
                                    <p className="text-xs text-emerald-700 mt-1">Your legal credentials have been manually verified. Clients can now discover and book consultations with you.</p>
                                </div>
                            </div>
                        ) : profileFields.verificationStatus === 'pending_review' ? (
                            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-bold text-amber-900">Pending Manual Compliance Review</h4>
                                    <p className="text-xs text-amber-800 mt-1">We have received your documents and bank/UPI details. Your profile is currently hidden from users until an administrator approves it.</p>
                                </div>
                            </div>
                        ) : profileFields.verificationStatus === 'rejected' ? (
                            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-bold text-rose-900">Verification Rejected — Action Required</h4>
                                    <p className="text-xs text-rose-700 mt-1">{profileFields.verificationNotes || "Please review your uploaded documents and resubmit."}</p>
                                </div>
                            </div>
                        ) : (
                            <div className="p-4 rounded-xl bg-zinc-100 border border-zinc-200 flex items-start gap-3">
                                <ShieldCheck className="w-5 h-5 text-zinc-700 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-bold text-zinc-900">Complete KYC to Get Listed</h4>
                                    <p className="text-xs text-zinc-600 mt-1">Upload your Bar Council Certificate, Aadhaar Card, and Bank/UPI details below, then submit for manual approval.</p>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="barCouncilNumber">Bar Council Enrollment No. *</Label>
                                <Input
                                    id="barCouncilNumber"
                                    name="barCouncilNumber"
                                    value={profileFields.barCouncilNumber || ''}
                                    onChange={handleProfileChange}
                                    placeholder="e.g. D/1234/2018"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="aadharNumber">Aadhaar Number *</Label>
                                <Input
                                    id="aadharNumber"
                                    name="aadharNumber"
                                    value={profileFields.aadharNumber || ''}
                                    onChange={handleProfileChange}
                                    placeholder="12-digit Aadhaar Number"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="panNumber">PAN Number (Optional)</Label>
                                <Input
                                    id="panNumber"
                                    name="panNumber"
                                    value={profileFields.panNumber || ''}
                                    onChange={handleProfileChange}
                                    placeholder="ABCDE1234F"
                                />
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-zinc-900">Legal & Identity Documents (PDF, JPG, PNG — Max 5MB)</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[
                                    { key: 'barCouncilCert' as const, label: 'Bar Council Certificate *', desc: 'Enrollment / Sanad certificate' },
                                    { key: 'aadharCard' as const, label: 'Aadhaar Card *', desc: 'Front & back or e-Aadhaar PDF' },
                                    { key: 'panCard' as const, label: 'PAN Card (Optional)', desc: 'For tax & payout verification' },
                                    { key: 'degreeCert' as const, label: 'Law Degree / LL.B. (Optional)', desc: 'University degree certificate' }
                                ].map((doc) => {
                                    const currentUrl = profileFields.verificationDocuments?.[doc.key];
                                    const isUploading = uploadingDoc === doc.key;
                                    return (
                                        <div key={doc.key} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 flex flex-col justify-between gap-3">
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-sm font-semibold text-zinc-900">{doc.label}</span>
                                                    {currentUrl ? (
                                                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">Uploaded</Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="text-[10px] text-zinc-500">Not Uploaded</Badge>
                                                    )}
                                                </div>
                                                <p className="text-xs text-zinc-500 mt-0.5">{doc.desc}</p>
                                            </div>

                                            <div className="flex items-center gap-2 pt-1">
                                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer transition-colors">
                                                    {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                                                    {isUploading ? 'Uploading...' : currentUrl ? 'Replace File' : 'Upload File'}
                                                    <input
                                                        type="file"
                                                        className="hidden"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        disabled={isUploading}
                                                        onChange={(e) => {
                                                            const f = e.target.files?.[0];
                                                            if (f) handleDocumentUpload(doc.key, f);
                                                        }}
                                                    />
                                                </label>
                                                {currentUrl && (
                                                    <a
                                                        href={resolveDocUrl(currentUrl)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 hover:text-zinc-900 underline ml-auto"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" /> View <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="p-4 rounded-xl border border-zinc-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="text-xs text-zinc-600">
                                <span className="font-semibold text-zinc-900 block">Bank & UPI Payout Status:</span>
                                {paymentFields.bankName && paymentFields.accountNumber && paymentFields.ifsc && paymentFields.upiId
                                    ? `${paymentFields.bankName} • ${paymentFields.ifsc} • UPI: ${paymentFields.upiId}`
                                    : 'Incomplete — please fill Bank Name, Account No., IFSC, and UPI ID in the Bank & UPI Details tab.'}
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => setActiveTab('payouts')}>
                                Edit Bank & UPI
                            </Button>
                        </div>
                    </CardContent>
                    <CardFooter className="border-t bg-slate-50/50 pt-6 flex justify-end gap-3">
                        <Button
                            onClick={handleSubmitVerification}
                            disabled={submittingVerification}
                            className="bg-zinc-900 hover:bg-zinc-800 text-white shadow-lg"
                        >
                            {submittingVerification ? (
                                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting for Review...</>
                            ) : (
                                <><ShieldCheck className="w-4 h-4 mr-2" /> Submit Profile for Verification</>
                            )}
                        </Button>
                    </CardFooter>
                </Card>
            )}

            {activeTab === "subscription" && (
                <Card className="border border-slate-200/80 shadow-sm overflow-hidden animate-in fade-in duration-300">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
                        <div className="flex items-center gap-2 text-primary">
                            <Zap className="h-5 w-5 fill-primary/10" />
                            <CardTitle className="text-lg font-bold">Chamber Plan & Quotas</CardTitle>
                        </div>
                        <CardDescription>View your active chamber membership tier, resource usage caps, and transaction commission rates.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        {loadingSub ? (
                            <div className="py-12 flex flex-col items-center justify-center gap-3">
                                <Loader2 className="h-8 w-8 text-primary animate-spin" />
                                <p className="text-slate-400 font-semibold text-xs">Syncing practice quotas...</p>
                            </div>
                        ) : subData ? (
                            <div className="space-y-6">
                                {/* Active Plan Banner */}
                                <div className="bg-primary/5 rounded-2xl border border-primary/10 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <span className="px-2.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-md text-[9px] font-extrabold uppercase tracking-wider">
                                            Active Chamber Membership
                                        </span>
                                        <h3 className="text-xl font-black text-slate-800 capitalize mt-2">{subData.subscription} Plan</h3>
                                        <p className="text-xs text-slate-500 font-medium">Your account limits and platform payout rules are governed by this plan.</p>
                                    </div>
                                    <Button 
                                        onClick={() => navigate('/subscription')}
                                        className="bg-primary hover:bg-primary/95 text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/10 flex items-center gap-1 px-5 h-10"
                                    >
                                        Upgrade Chamber <ArrowRight className="h-3.5 w-3.5" />
                                    </Button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                                    {/* 1. Case Capacity */}
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 space-y-4 flex flex-col justify-between">
                                        <div>
                                            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Active Case Capacity</span>
                                            <p className="text-lg font-black text-slate-850 mt-1">
                                                {subData.usage.activeCases} / {subData.limits.activeCases >= 999999 ? "∞" : subData.limits.activeCases}
                                            </p>
                                        </div>
                                        <div className="space-y-1.5">
                                            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                                <div 
                                                    className="h-2 rounded-full bg-primary"
                                                    style={{ width: `${subData.limits.activeCases >= 999999 ? 100 : Math.min((subData.usage.activeCases / subData.limits.activeCases) * 100, 100)}%` }}
                                                />
                                            </div>
                                            <span className="text-[9px] text-slate-400 font-bold block text-right">
                                                {subData.limits.activeCases >= 999999 ? "Unlimited slots" : `${subData.limits.activeCases - subData.usage.activeCases} slots remaining`}
                                            </span>
                                        </div>
                                    </div>

                                    {/* 2. Blog Posts */}
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 space-y-4 flex flex-col justify-between">
                                        <div>
                                            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Weekly Blog Posts</span>
                                            <p className="text-lg font-black text-slate-850 mt-1">
                                                {subData.usage.blogsThisWeek} / {subData.limits.blogsPerWeek >= 999999 ? "∞" : subData.limits.blogsPerWeek}
                                            </p>
                                        </div>
                                        <div className="space-y-1.5">
                                            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                                <div 
                                                    className="h-2 rounded-full bg-primary"
                                                    style={{ width: `${subData.limits.blogsPerWeek >= 999999 ? 100 : Math.min((subData.usage.blogsThisWeek / subData.limits.blogsPerWeek) * 100, 100)}%` }}
                                                />
                                            </div>
                                            <span className="text-[9px] text-slate-400 font-bold block text-right">
                                                {subData.limits.blogsPerWeek >= 999999 ? "Unlimited articles" : `${Math.max(subData.limits.blogsPerWeek - subData.usage.blogsThisWeek, 0)} posts left this week`}
                                            </span>
                                        </div>
                                    </div>

                                    {/* 3. Platform Rate */}
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                                        <div>
                                            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Platform Commission</span>
                                            <p className="text-lg font-black text-slate-850 mt-1">{subData.limits.commissionPercent}%</p>
                                        </div>
                                        <p className="text-[10px] text-slate-400 leading-normal font-medium">
                                            The platform commission rate deducted from consultation payouts.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="py-8 text-center text-slate-400 text-xs">
                                Failed to fetch subscription details.
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
