export interface PortalPolicyDefault {
    title: string;
    slug: string;
    subtitle: string;
    lastUpdated: string;
    contentHtml: string;
}

export const DEFAULT_PORTAL_POLICIES: Record<string, PortalPolicyDefault> = {
    'lawyer-privacy-policy': {
        title: 'Advocate Portal Privacy & KYC Policy',
        slug: 'lawyer-privacy-policy',
        subtitle: 'How Vidhik AI collects, verifies, encrypts, and restricts access to Advocate KYC, Aadhaar, PAN, and Bar Council records.',
        lastUpdated: 'December 2026',
        contentHtml: `
            <h2>1. Purpose of Advocate Data Collection</h2>
            <p>This Advocate Portal Privacy Policy applies to legal professionals registering on <strong>lawyer.vidhikai.com</strong>. We collect identity and Bar Council credentials strictly to verify advocate authenticity and protect platform clients.</p>
            <h2>2. Identity &amp; Professional KYC Data</h2>
            <ul>
                <li><strong>Personal &amp; Contact Data:</strong> Full name, date of birth, mobile number, email address, and chamber address.</li>
                <li><strong>Identity Documents:</strong> Aadhaar Card (masked/standard) and PAN Card for identity and payout tax compliance.</li>
                <li><strong>Professional Credentials:</strong> State Bar Council name, enrollment number, Advocate Enrollment Certificate, and Bar Council Identity Card.</li>
                <li><strong>Payout Details:</strong> Bank account number, IFSC code, and UPI ID for consultation and milestone settlements.</li>
            </ul>
            <h2>3. Strict Access Control &amp; Non-Disclosure</h2>
            <p>Aadhaar, PAN, and Bar Council verification documents are <strong>never exposed on public profiles</strong>. Access is restricted to authorized Vidhik AI compliance administrators via short-lived, encrypted, time-limited links, with every review action recorded in an immutable audit log.</p>
            <h2>4. Retention &amp; Compliance Contact</h2>
            <p>Verification records and version history are retained for regulatory and audit compliance. For privacy inquiries, contact <a href="mailto:support@vidhikai.com">support@vidhikai.com</a>.</p>
        `
    },
    'lawyer-terms': {
        title: 'Advocate Network Terms & Conditions',
        slug: 'lawyer-terms',
        subtitle: 'Professional terms governing advocate onboarding, Bar Council verification, client consultations, and conduct on Vidhik AI.',
        lastUpdated: 'December 2026',
        contentHtml: `
            <h2>1. Eligibility &amp; Mandatory Verification</h2>
            <p>Only advocates holding an active, valid enrollment with a recognized State Bar Council in India may register on the Vidhik AI Advocate Portal. Access to the active lawyer dashboard and client services is strictly withheld until manual admin approval.</p>
            <h2>2. Authenticity of Documents</h2>
            <ul>
                <li>You warrant that all submitted personal details, Aadhaar, PAN, and Bar Council certificates are genuine and up to date.</li>
                <li>Submitting falsified or misleading credentials will result in permanent rejection and account closure.</li>
            </ul>
            <h2>3. Professional Conduct &amp; Confidentiality</h2>
            <p>Advocates must uphold Bar Council of India standards of professional ethics, maintain strict client-attorney confidentiality for all reviewed documents and consultations, and deliver timely milestone updates.</p>
            <h2>4. Payouts &amp; Support</h2>
            <p>Consultation and case milestone payouts are settled to your verified bank/UPI details subject to applicable platform and tax deductions. Contact <a href="mailto:support@vidhikai.com">support@vidhikai.com</a> for assistance.</p>
        `
    }
};
