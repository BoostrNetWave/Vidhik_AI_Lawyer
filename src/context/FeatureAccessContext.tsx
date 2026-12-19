import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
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

interface FeatureAccessContextValue {
    lawyerFeatures: Record<string, boolean>;
    loading: boolean;
    isLawyerFeatureEnabled: (key: LawyerFeatureKey | string) => boolean;
    refreshFeatures: () => Promise<void>;
}

const FeatureAccessContext = createContext<FeatureAccessContextValue>({
    lawyerFeatures: {},
    loading: false,
    isLawyerFeatureEnabled: () => true,
    refreshFeatures: async () => {},
});

export const FeatureAccessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [lawyerFeatures, setLawyerFeatures] = useState<Record<string, boolean>>({});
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

    const isLawyerFeatureEnabled = useCallback(
        (key: LawyerFeatureKey | string) => lawyerFeatures[key] !== false,
        [lawyerFeatures]
    );

    return (
        <FeatureAccessContext.Provider
            value={{ lawyerFeatures, loading, isLawyerFeatureEnabled, refreshFeatures }}
        >
            {children}
        </FeatureAccessContext.Provider>
    );
};

export const useFeatureAccess = () => useContext(FeatureAccessContext);
