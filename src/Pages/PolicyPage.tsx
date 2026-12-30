import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ShieldCheck, FileText, Loader2 } from "lucide-react";
import api from "../lib/api";
import logo from "../assets/logo.png";

interface PolicyData {
    title: string;
    subtitle: string;
    lastUpdated: string;
    contentHtml: string;
}

export default function PolicyPage({ type }: { type: "privacy" | "terms" }) {
    const location = useLocation();
    const slug = type === "privacy" ? "lawyer-privacy-policy" : "lawyer-terms";
    const [policy, setPolicy] = useState<PolicyData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPolicy = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/policy/${slug}`);
                if (res.data?.policy) {
                    setPolicy(res.data.policy);
                }
            } catch {
                // fallback below
            } finally {
                setLoading(false);
            }
        };
        fetchPolicy();
    }, [slug, location.pathname]);

    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col">
            <header className="bg-white border-b border-zinc-200 px-6 py-4">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <Link to="/signup" className="flex items-center gap-2">
                        <img src={logo} alt="Vidhik AI" className="h-8 w-auto object-contain" />
                    </Link>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                        <Link to="/signup" className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900">
                            <ArrowLeft className="h-3.5 w-3.5" /> Back to Advocate Sign Up
                        </Link>
                        <Link to="/login" className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800">
                            Sign In
                        </Link>
                    </div>
                </div>
            </header>

            <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
                {loading ? (
                    <div className="flex h-64 items-center justify-center">
                        <Loader2 className="h-7 w-7 animate-spin text-zinc-900" />
                    </div>
                ) : (
                    <article className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 sm:p-10 space-y-6">
                        <div className="border-b border-zinc-100 pb-6 space-y-3">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 text-zinc-800 text-[11px] font-bold uppercase tracking-wider">
                                {type === "privacy" ? <ShieldCheck className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                                Advocate Portal Policy • Updated {policy?.lastUpdated || "December 2026"}
                            </div>
                            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
                                {policy?.title || (type === "privacy" ? "Advocate Portal Privacy & KYC Policy" : "Advocate Network Terms & Conditions")}
                            </h1>
                            {policy?.subtitle && (
                                <p className="text-sm text-zinc-500 leading-relaxed">{policy.subtitle}</p>
                            )}
                        </div>

                        <div
                            className="prose prose-zinc prose-sm sm:prose-base max-w-none prose-headings:font-display prose-headings:font-bold prose-headings:text-zinc-900 prose-p:text-zinc-600 prose-li:text-zinc-600"
                            dangerouslySetInnerHTML={{
                                __html: policy?.contentHtml || "<p>Policy content is managed by Vidhik AI Administration.</p>"
                            }}
                        />
                    </article>
                )}
            </main>
        </div>
    );
}
