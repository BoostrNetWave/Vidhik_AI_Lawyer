import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ShieldAlert, ArrowLeft } from 'lucide-react';
import api from '../lib/api';

export type LawyerFeatureKey =
    | 'bookings'
    | 'live_consultations'
    | 'case_management'
    | 'subscription'
    | 'payments'
    | 'blog_posts'
    | 'support'
    | 'website_content';

export type FeatureAccessMode = 'enabled' | 'coming_soon' | 'hidden';

const normalizeMode = (val: any): FeatureAccessMode => {
    if (val === 'coming_soon' || val === 'hidden' || val === 'enabled') return val;
    if (val === false) return 'hidden';
    return 'enabled';
};

interface FeatureAccessContextValue {
    lawyerFeatures: Record<string, FeatureAccessMode | boolean>;
    loading: boolean;
    getLawyerFeatureStatus: (key: LawyerFeatureKey | string) => FeatureAccessMode;
    isLawyerFeatureEnabled: (key: LawyerFeatureKey | string) => boolean;
    refreshFeatures: () => Promise<void>;
}

const FeatureAccessContext = createContext<FeatureAccessContextValue>({
    lawyerFeatures: {},
    loading: false,
    getLawyerFeatureStatus: () => 'enabled',
    isLawyerFeatureEnabled: () => true,
    refreshFeatures: async () => {},
});

export const FeatureAccessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [lawyerFeatures, setLawyerFeatures] = useState<Record<string, FeatureAccessMode | boolean>>({});
    const [loading, setLoading] = useState(true);

    const refreshFeatures = useCallback(async () => {
        try {
            const res = await api.get('/features');
            if (res.data?.success && res.data?.data?.lawyer) {
                setLawyerFeatures(res.data.data.lawyer);
            }
        } catch {
            // Fail open to defaults
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshFeatures();
        const onFocus = () => refreshFeatures();
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [refreshFeatures]);

    const getLawyerFeatureStatus = useCallback(
        (key: LawyerFeatureKey | string): FeatureAccessMode => normalizeMode(lawyerFeatures[key]),
        [lawyerFeatures]
    );

    // Visible in sidebar for both 'enabled' and 'coming_soon'
    const isLawyerFeatureEnabled = useCallback(
        (key: LawyerFeatureKey | string) => getLawyerFeatureStatus(key) !== 'hidden',
        [getLawyerFeatureStatus]
    );

    return (
        <FeatureAccessContext.Provider
            value={{ lawyerFeatures, loading, getLawyerFeatureStatus, isLawyerFeatureEnabled, refreshFeatures }}
        >
            {children}
        </FeatureAccessContext.Provider>
    );
};

export const useFeatureAccess = () => useContext(FeatureAccessContext);

export const LawyerFeatureGuard: React.FC<{
    featureKey: LawyerFeatureKey;
    children: React.ReactNode;
}> = ({ featureKey, children }) => {
    const { getLawyerFeatureStatus, loading } = useFeatureAccess();
    const navigate = useNavigate();

    const status = getLawyerFeatureStatus(featureKey);

    if (!loading && status === 'coming_soon') {
        return (
            <div className="min-h-[75vh] flex items-center justify-center bg-zinc-50/50 p-6">
                <div className="max-w-md w-full bg-white rounded-2xl border border-zinc-200 shadow-sm p-8 text-center space-y-4">
                    <div className="mx-auto w-12 h-12 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900">
                        <Clock className="h-5 w-5" />
                    </div>
                    <div className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-zinc-700 text-[11px] font-semibold uppercase tracking-wider">
                        Coming Soon
                    </div>
                    <h1 className="text-xl font-bold text-zinc-900">We're Working on This Feature</h1>
                    <p className="text-sm text-zinc-500 leading-relaxed">
                        This section is currently under development and will be available soon. Thank you for your patience.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (!loading && status === 'hidden') {
        return (
            <div className="min-h-[75vh] flex items-center justify-center bg-zinc-50/50 p-6">
                <div className="max-w-md w-full bg-white rounded-2xl border border-zinc-200 shadow-sm p-8 text-center space-y-4">
                    <div className="mx-auto w-12 h-12 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900">
                        <ShieldAlert className="h-5 w-5" />
                    </div>
                    <h1 className="text-xl font-bold text-zinc-900">Feature Currently Unavailable</h1>
                    <p className="text-sm text-zinc-500 leading-relaxed">
                        This feature has been temporarily hidden by the platform administrator. Please check back later.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return <>{children}</>;
};
