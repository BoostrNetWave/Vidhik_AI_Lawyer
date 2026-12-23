import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, KeyRound, Eye, EyeOff, Loader2, ArrowLeft, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import { Button } from '../Components/ui/button';
import { Input } from '../Components/ui/input';
import { Label } from '../Components/ui/label';
import api from '../lib/api';
import logo from '../assets/logo.png';

const ForgotPassword: React.FC = () => {
    const [step, setStep] = useState<'email' | 'reset'>('email');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const navigate = useNavigate();

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');

        if (!email.trim() || !email.includes('@')) {
            setError('Please enter a valid email address');
            return;
        }

        setLoading(true);
        try {
            const res = await api.post('/auth/forgot-password', { email: email.trim() });
            setSuccessMessage(res.data?.message || 'Reset code sent to your email.');
            setStep('reset');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to send reset code. Please check your email or SMTP settings.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        setError('');
        setSuccessMessage('');
        setResending(true);
        try {
            const res = await api.post('/auth/forgot-password', { email: email.trim() });
            setSuccessMessage(res.data?.message || 'A new reset code has been sent.');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to resend reset code.');
        } finally {
            setResending(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');

        if (!otp.trim() || otp.trim().length !== 6) {
            setError('Please enter the 6-digit verification code');
            return;
        }
        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);
        try {
            const res = await api.post('/auth/reset-password', {
                email: email.trim(),
                otp: otp.trim(),
                newPassword
            });
            setSuccessMessage(res.data?.message || 'Password reset successful! Redirecting to login...');
            setTimeout(() => {
                navigate('/login', { replace: true });
            }, 1500);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to reset password. Please check your OTP and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen w-full font-sans bg-zinc-50">
            {/* Left - Branding Panel */}
            <div className="hidden lg:flex lg:w-5/12 bg-zinc-950 relative overflow-hidden items-center justify-center p-12 select-none border-r border-zinc-800/80">
                <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-zinc-800/20 to-transparent blur-3xl pointer-events-none" />
                <div className="absolute -bottom-40 -left-40 w-[400px] h-[400px] rounded-full bg-zinc-800/30 blur-[100px] pointer-events-none" />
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
                        Advocate Account Recovery
                    </h2>
                    <p className="text-slate-300/85 text-sm leading-relaxed mb-8">
                        Reset your Vidhik AI Advocate Portal password securely with a 6-digit verification code sent to your registered email.
                    </p>
                    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5 flex items-start gap-3">
                        <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-semibold text-white">Time-Limited Security Code</p>
                            <p className="text-xs text-slate-400 mt-1">Verification codes expire in 15 minutes and are invalidated after use.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right - Form Container */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-12 md:p-16 bg-zinc-50 relative overflow-hidden">
                <div className="w-full max-w-md relative z-10">
                    <div className="text-center mb-8 lg:hidden">
                        <Link to="/" className="inline-flex items-center">
                            <img src={logo} alt="Vidhik AI" className="h-9 w-auto object-contain" />
                        </Link>
                    </div>

                    <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-8 sm:p-10 w-full">
                        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 transition-colors mb-6">
                            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                        </Link>

                        <div className="mb-6">
                            <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 font-display">
                                {step === 'email' ? 'Forgot Password?' : 'Reset Password'}
                            </h2>
                            <p className="mt-2 text-sm text-slate-500">
                                {step === 'email'
                                    ? 'Enter your registered advocate email to receive a 6-digit reset OTP.'
                                    : `Enter the 6-digit OTP sent to ${email} and set a new password.`}
                            </p>
                        </div>

                        {error && (
                            <div className="mb-5 bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-rose-700 text-xs font-semibold">
                                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                <p>{error}</p>
                            </div>
                        )}

                        {successMessage && (
                            <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-2.5 text-emerald-800 text-xs font-semibold">
                                <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0 text-emerald-600" />
                                <p>{successMessage}</p>
                            </div>
                        )}

                        {step === 'email' ? (
                            <form onSubmit={handleSendOtp} className="space-y-5">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Official Email</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="advocate@barcouncil.org"
                                            autoComplete="email"
                                            className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg"
                                            required
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-semibold h-11 rounded-lg flex items-center justify-center transition-all"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Sending Reset OTP...
                                        </>
                                    ) : (
                                        <span>Send Reset OTP</span>
                                    )}
                                </Button>
                            </form>
                        ) : (
                            <form onSubmit={handleResetPassword} className="space-y-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">6-Digit OTP</Label>
                                        <button
                                            type="button"
                                            onClick={handleResendOtp}
                                            disabled={resending}
                                            className="text-xs font-semibold text-zinc-900 hover:underline disabled:opacity-50"
                                        >
                                            {resending ? 'Resending...' : 'Resend OTP'}
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type="text"
                                            maxLength={6}
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                            placeholder="123456"
                                            className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg tracking-[0.3em] font-mono font-bold"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">New Password</Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type={showPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="Minimum 6 characters"
                                            className="pl-10 pr-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Confirm New Password</Label>
                                    <div className="relative">
                                        <CheckCircle2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type={showPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Re-enter password"
                                            className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg"
                                            required
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-semibold h-11 rounded-lg flex items-center justify-center transition-all mt-2"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Updating Password...
                                        </>
                                    ) : (
                                        <span>Update Password</span>
                                    )}
                                </Button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
