import crypto from 'crypto';

const getSecret = () => process.env.JWT_SECRET || 'vidhik_ai_shared_secret_2024';

export interface SignedDocPayload {
    filename: string;
    userId: string;
    exp: number;
}

/**
 * Generates a short-lived HMAC-signed token for secure KYC document access.
 */
export const signKycDocToken = (filename: string, userId: string, ttlSeconds = 900): string => {
    const payload: SignedDocPayload = {
        filename,
        userId,
        exp: Math.floor(Date.now() / 1000) + ttlSeconds
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
};

export const verifyKycDocToken = (token: string): SignedDocPayload | null => {
    try {
        const [encoded, sig] = token.split('.');
        if (!encoded || !sig) return null;
        const expected = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
        if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
        const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedDocPayload;
        if (!payload.filename || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return payload;
    } catch {
        return null;
    }
};
