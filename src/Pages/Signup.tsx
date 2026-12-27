import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User, AlertCircle, Eye, EyeOff, Loader2, Star, ShieldCheck, CheckCircle2 } from 'lucide-react';
import logo from '../assets/logo.png';
import { Button } from '../Components/ui/button';
import { Input } from '../Components/ui/input';
import { Label } from '../Components/ui/label';
import api from '../lib/api';

const Signup: React.FC = () => {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [agreePrivacy, setAgreePrivacy] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const navigate = useNavigate();

    const validateForm = () => {
        if (!fullName.trim()) {
            setError('Full name is required');
            return false;
        }
        if (fullName.trim().length < 2) {
            setError('Full name must be at least 2 characters');
            return false;
        }
        if (!email.trim()) {
            setError('Email is required');
            return false;
        }
        if (!email.includes('@') || !email.includes('.')) {
            setError('Please enter a valid email address');
            return false;
        }
        if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
            setError('Please enter a valid 10-digit mobile number');
            return false;
        }
        if (!password.trim()) {
            setError('Password is required');
            return false;
        }
        if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
            setError('Password must be at least 8 characters and include both letters and numbers');
            return false;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return false;
        }
        if (!agreeTerms) {
            setError('You must accept the Terms & Conditions to register');
            return false;
        }
        if (!agreePrivacy) {
            setError('You must accept the Privacy Policy to register');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!validateForm()) {
            return;
        }
        
        setError('');
        setLoading(true);
        setSuccess(false);

        try {
            const response = await api.post('/auth/register', { 
                email: email.trim(), 
                fullName: fullName.trim(), 
                phone: phone.trim(),
                password: password.trim(),
                confirmPassword: confirmPassword.trim(),
                termsAccepted: agreeTerms,
                privacyAccepted: agreePrivacy
            });
            
            if (response.data) {
                setSuccess(true);
                localStorage.setItem('pending_verification_email', email.trim());
                
                setTimeout(() => {
                    navigate('/verify-otp', { 
                        state: { email: email.trim() },
                        replace: true 
                    });
                }, 1200);
            }
        } catch (err: any) {
            console.error('Registration error:', err);
            setError(err.response?.data?.message || 'Registration failed. Please check your details and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen w-full font-sans bg-zinc-50">
            {/* Left - Branding Panel */}
            <div className="hidden lg:flex lg:w-5/12 bg-zinc-950 relative overflow-hidden items-center justify-center p-12 select-none border-r border-zinc-800/80">
                {/* Decorative glows */}
                <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-zinc-800/20 to-transparent blur-3xl pointer-events-none" />
                <div className="absolute -bottom-40 -left-40 w-[400px] h-[400px] rounded-full bg-zinc-800/30 blur-[100px] pointer-events-none" />
                <div className="absolute -top-40 -right-40 w-[400px] h-[400px] rounded-full bg-zinc-800/30 blur-[100px] pointer-events-none" />
                
                {/* Dots grid pattern */}
                <div 
                    className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
                        backgroundSize: '24px 24px'
                    }}
                />

                <div className="relative z-10 text-white max-w-md">
                    <Link to="/" className="inline-flex items-center mb-10 transition-transform duration-300 hover:scale-105 bg-white px-4 py-2 rounded-2xl shadow-sm border border-white/20">
                        <img src={logo} alt="Vidhik AI" className="h-8 w-auto object-contain" />
                    </Link>
                    
                    <h2 className="font-display text-4xl font-extrabold mb-6 leading-tight">
                        Advanced Practice Space for Lawyers
                    </h2>
                    <p className="text-slate-300/85 text-sm leading-relaxed mb-10">
                        Join India's premier legal intelligence network. Receive high-intent client cases, submit tailored proposals, and manage end-to-end litigation workflows.
                    </p>
                    
                    {/* Premium Card Testimonial */}
                    <div className="bg-zinc-900/40 backdrop-blur-2xl rounded-2xl p-6 border border-white/10 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)]">
                        <div className="flex gap-1 mb-4">
                            {[...Array(5)].map((_, i) => (
                                <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                            ))}
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed mb-4 italic">
                            "Vidhik AI has completely transformed our practice management. The case discovery and roadmap milestones keep our clients fully engaged."
                        </p>
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold shadow-md">
                                SN
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-white">Adv. Sneha Nambiar</p>
                                <p className="text-xs text-slate-400">Supreme Court & Commercial Litigator</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right - Form Container */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-12 md:p-16 bg-zinc-50 relative overflow-hidden">
                {/* Dots grid pattern for Right Panel */}
                <div 
                    className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, #18181b 1px, transparent 0)`,
                        backgroundSize: '20px 20px'
                    }}
                />

                <div className="w-full max-w-md relative z-10">
                    {/* Small Logo for mobile view */}
                    <div className="text-center mb-8 lg:hidden">
                        <Link to="/" className="inline-flex items-center">
                            <img src={logo} alt="Vidhik AI" className="h-9 w-auto object-contain" />
                        </Link>
                    </div>

                    <div className="bg-white/60 backdrop-blur-3xl border border-white shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] rounded-3xl p-8 sm:p-10 w-full relative">
                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 font-display">
                                Advocate Registration
                            </h2>
                            <p className="mt-2.5 text-sm text-slate-500">
                                Register your practice on the Vidhik AI lawyer network.
                            </p>
                        </div>

                        {error && (
                            <div className="mb-5 bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-rose-700 text-xs font-semibold animate-in fade-in">
                                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                <p className="leading-normal">{error}</p>
                            </div>
                        )}

                        {success && (
                            <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-2.5 text-emerald-800 text-xs font-semibold animate-in fade-in">
                                <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0 text-emerald-600" />
                                <p className="leading-normal">Account registered! Redirecting to OTP verification...</p>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Full Name</Label>
                                <div className="relative">
                                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                                    <Input 
                                        type="text"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder="Adv. Rajesh Sharma" 
                                        autoComplete="name" 
                                        className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 focus:ring-zinc-900/10 focus-visible:ring-zinc-900/10 focus-visible:border-zinc-900 transition-all rounded-lg"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Official Email</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                                    <Input 
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="advocate@barcouncil.org" 
                                        autoComplete="email" 
                                        className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 focus:ring-zinc-900/10 focus-visible:ring-zinc-900/10 focus-visible:border-zinc-900 transition-all rounded-lg"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Mobile Number</Label>
                                <Input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+91 98765 43210"
                                    autoComplete="tel"
                                    className="h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                                    <Input
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Min 8 chars (letters & numbers)"
                                        autoComplete="new-password"
                                        className="pl-10 pr-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 focus:ring-zinc-900/10 focus-visible:ring-zinc-900/10 focus-visible:border-zinc-900 transition-all rounded-lg"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 hover:bg-transparent text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center cursor-pointer"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                        <span className="sr-only">Toggle password visibility</span>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Confirm Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                                    <Input
                                        type={showPassword ? "text" : "password"}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Re-enter password"
                                        autoComplete="new-password"
                                        className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2 pt-1">
                                <div className="flex items-start space-x-2">
                                    <input 
                                        type="checkbox" 
                                        id="terms" 
                                        checked={agreeTerms}
                                        onChange={(e) => setAgreeTerms(e.target.checked)}
                                        className="mt-1 rounded border-slate-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                                    />
                                    <Label htmlFor="terms" className="text-xs font-medium text-slate-500 leading-snug cursor-pointer select-none">
                                        I accept the{" "}
                                        <a href="https://vidhikai.com/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="font-semibold text-zinc-900 hover:underline">
                                            Terms & Conditions
                                        </a>{" "}
                                        and confirm my Bar Council enrollment.
                                    </Label>
                                </div>
                                <div className="flex items-start space-x-2">
                                    <input 
                                        type="checkbox" 
                                        id="privacy" 
                                        checked={agreePrivacy}
                                        onChange={(e) => setAgreePrivacy(e.target.checked)}
                                        className="mt-1 rounded border-slate-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                                    />
                                    <Label htmlFor="privacy" className="text-xs font-medium text-slate-500 leading-snug cursor-pointer select-none">
                                        I accept the{" "}
                                        <a href="https://vidhikai.com/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold text-zinc-900 hover:underline">
                                            Privacy Policy
                                        </a>{" "}
                                        for identity & KYC document verification.
                                    </Label>
                                </div>
                            </div>

                            <Button 
                                type="submit" 
                                disabled={loading} 
                                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-semibold h-11 rounded-lg flex items-center justify-center transition-all duration-300 shadow-sm hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:pointer-events-none mt-2"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Registering & Sending OTP...
                                    </>
                                ) : (
                                    <span>Register Advocate Account</span>
                                )}
                            </Button>
                        </form>

                        <div className="mt-6 text-center text-sm text-zinc-500 border-t border-zinc-100 pt-5">
                            Already registered as an advocate?{" "}
                            <Link to="/login" className="font-semibold text-zinc-900 hover:text-zinc-600 transition-colors">
                                Sign in
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Signup;
