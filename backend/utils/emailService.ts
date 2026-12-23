import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

let lastEmailError: string | null = null;
export const getLastEmailError = () => lastEmailError;

let dbSmtpCache: { value: any; ts: number } | null = null;
const resolveDbSmtpConfig = async (): Promise<any> => {
    try {
        if (dbSmtpCache && Date.now() - dbSmtpCache.ts < 15000) {
            return dbSmtpCache.value;
        }
        if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
            const doc = await mongoose.connection.db.collection('systemconfigs').findOne({ key: 'SMTP_CONFIG' });
            const val = doc?.value && typeof doc.value === 'object' ? doc.value : null;
            dbSmtpCache = { value: val, ts: Date.now() };
            return val;
        }
    } catch {
        // fallback to .env
    }
    return null;
};

// Helper to mask sensitive strings in logs
const maskSecret = (str?: string) => {
    if (!str) return 'NOT SET';
    if (str.length <= 4) return '****';
    return `${str.substring(0, 2)}****${str.substring(str.length - 2)}`;
};

/**
 * Resolve SMTP transport configuration options dynamically from Admin SystemConfig or .env
 */
export const getEmailConfig = (dbOverride?: any) => {
    const rawUser = (dbOverride?.user || process.env.SMTP_USER || '').trim();
    const rawPass = (dbOverride?.pass || process.env.SMTP_PASS || '').trim();
    const explicitHost = (dbOverride?.host || process.env.SMTP_HOST || '').trim();
    const rawPort = dbOverride?.port ?? process.env.SMTP_PORT;
    const explicitPort = rawPort ? parseInt(String(rawPort), 10) : undefined;
    const rawSecure = dbOverride?.secure ?? process.env.SMTP_SECURE;
    const explicitSecure = rawSecure !== undefined && rawSecure !== ''
        ? (rawSecure === true || rawSecure === 'true' || rawSecure === '1')
        : undefined;
    const explicitService = (process.env.SMTP_SERVICE || '').trim().toLowerCase();

    const user = rawUser;
    const pass = rawPass;

    let host = explicitHost;
    let port = explicitPort;
    let secure = explicitSecure;

    if (!host && !explicitService) {
        if (user.toLowerCase().includes('@gmail.com')) {
            host = 'smtp.gmail.com';
        } else if (user.toLowerCase().includes('@boostrnetwave.com') || user.toLowerCase().includes('@zoho')) {
            host = 'smtppro.zoho.in';
        } else {
            host = 'smtp.gmail.com';
        }
    }

    if (port === undefined) {
        port = (secure === false) ? 587 : 465;
    }

    if (secure === undefined) {
        secure = port === 465;
    }

    const from = process.env.SMTP_FROM || `"Vidhik Lawyer Admin" <${user}>`;

    return {
        user,
        pass,
        host,
        port,
        secure,
        from,
        service: explicitService || undefined
    };
};

let cachedTransporter: nodemailer.Transporter | null = null;
let cachedSignature = '';

export const createEmailTransporter = (dbOverride?: any): nodemailer.Transporter => {
    const config = getEmailConfig(dbOverride);

    console.log(`[Lawyer EmailService] Initializing Transporter: Host=${config.host || config.service}, Port=${config.port}, Secure=${config.secure}, User=${config.user}, Pass=${maskSecret(config.pass)}`);

    const transportOpts: any = {
        auth: {
            user: config.user,
            pass: config.pass
        },
        connectionTimeout: 15000, // 15 seconds
        greetingTimeout: 10000,   // 10 seconds
        socketTimeout: 20000,     // 20 seconds
        tls: {
            rejectUnauthorized: false // Avoid SSL certificate handshake drops on cloud servers
        }
    };

    if (config.service) {
        transportOpts.service = config.service;
    } else {
        transportOpts.host = config.host;
        transportOpts.port = config.port;
        transportOpts.secure = config.secure;
    }

    return nodemailer.createTransport(transportOpts);
};

export const getTransporter = async (): Promise<{ transporter: nodemailer.Transporter; config: ReturnType<typeof getEmailConfig> }> => {
    const dbOverride = await resolveDbSmtpConfig();
    const config = getEmailConfig(dbOverride);
    const sig = `${config.host}|${config.port}|${config.secure}|${config.user}|${config.pass}`;
    if (!cachedTransporter || cachedSignature !== sig) {
        cachedTransporter = createEmailTransporter(dbOverride);
        cachedSignature = sig;
    }
    return { transporter: cachedTransporter, config };
};

/**
 * Verify SMTP connectivity on server startup and output comprehensive diagnostic messages.
 */
export const verifyEmailConfiguration = async (): Promise<boolean> => {
    try {
        const { transporter, config } = await getTransporter();
        if (!config.user || !config.pass) {
            lastEmailError = 'SMTP_USER or SMTP_PASS is not configured.';
            return false;
        }
        console.log(`[Lawyer EmailService] 🔍 Verifying SMTP connection to ${config.host || config.service}:${config.port}...`);
        
        await transporter.verify();
        lastEmailError = null;
        console.log(`[Lawyer EmailService] ✅ SMTP connection verified successfully! Emails are ready to send via ${config.user}.`);
        return true;
    } catch (error: any) {
        lastEmailError = `${error.code || 'SMTP_ERR'}: ${error.message}`;
        const config = getEmailConfig();
        console.error(`\n======================================================`);
        console.error(`❌ [Lawyer EmailService] SMTP Connection Verification FAILED!`);
        console.error(`Host: ${config.host || config.service}, Port: ${config.port}, User: ${config.user}`);
        console.error(`Error Code: ${error.code || 'UNKNOWN'}, Message: ${error.message}`);
        console.error(`------------------------------------------------------`);
        if (error.message && (error.message.includes('535') || error.message.includes('Authentication Failed') || error.message.includes('BadCredentials'))) {
            if (config.user.includes('@gmail.com')) {
                console.error(`👉 GMAIL DETECTED:`);
                console.error(`   1. Normal Gmail passwords are not allowed for SMTP.`);
                console.error(`   2. Generate a 16-character Google App Password from https://myaccount.google.com/apppasswords`);
                console.error(`   3. Update SMTP_PASS with the generated app password.`);
            } else if (config.user.includes('@boostrnetwave.com') || config.user.includes('zoho')) {
                console.error(`👉 ZOHO MAIL DETECTED:`);
                console.error(`   1. If Two-Factor Authentication (2FA) is enabled on Zoho, generate an Application-Specific Password from https://accounts.zoho.in -> Security -> App Passwords.`);
                console.error(`   2. Ensure 'SMTP Access' is toggled ON in Zoho Mail Admin Console.`);
            }
        }
        console.error(`======================================================\n`);
        return false;
    }
};

/**
 * Standard Vidhik AI Email wrapper with branded responsive layout
 */
export const wrapEmailTemplate = (contentHtml: string, title = 'Vidhik AI Notification'): string => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f9; padding: 30px 15px;">
            <tr>
                <td align="center">
                    <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;">
                        <!-- Header -->
                        <tr>
                            <td style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 28px 30px; text-align: center;">
                                <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">
                                    ⚖️ Vidhik AI
                                </h1>
                                <p style="margin: 5px 0 0 0; color: #e0e7ff; font-size: 13px; letter-spacing: 0.5px; text-transform: uppercase;">
                                    Lawyer Admin & Case Operations
                                </p>
                            </td>
                        </tr>
                        <!-- Content -->
                        <tr>
                            <td style="padding: 32px 30px; line-height: 1.6; font-size: 15px; color: #334155;">
                                ${contentHtml}
                            </td>
                        </tr>
                        <!-- Footer -->
                        <tr>
                            <td style="background-color: #f8fafc; padding: 20px 30px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                                <p style="margin: 0 0 6px 0;">This is an automated notification from <strong>Vidhik AI</strong>.</p>
                                <p style="margin: 0;">&copy; ${new Date().getFullYear()} Vidhik AI. All rights reserved.</p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
};

/**
 * Send email asynchronously
 */
export const sendEmail = async (to: string, subject: string, html: string): Promise<boolean> => {
    try {
        if (!to || !to.trim()) {
            console.warn('[Lawyer EmailService] ⚠️ Cannot send email: recipient address is empty');
            return false;
        }

        const { transporter, config } = await getTransporter();
        if (!config.user || !config.pass) {
            lastEmailError = 'SMTP_USER or SMTP_PASS is missing.';
            return false;
        }

        const formattedHtml = html.includes('<!DOCTYPE html>') ? html : wrapEmailTemplate(html, subject);

        const mailOptions = {
            from: config.from,
            to: to.trim(),
            subject,
            html: formattedHtml
        };

        console.log(`[Lawyer EmailService] 📤 Sending email to: "${to}" | Subject: "${subject}"...`);
        const info = await transporter.sendMail(mailOptions);
        lastEmailError = null;
        console.log(`[Lawyer EmailService] ✅ Email delivered successfully to "${to}" (Message ID: ${info.messageId || 'OK'})`);
        return true;
    } catch (error: any) {
        lastEmailError = `${error.code || 'SMTP_ERR'} ${error.responseCode || ''}: ${error.message}`.trim();
        console.error(`[Lawyer EmailService] ❌ Failed to send email to "${to}":`, lastEmailError);
        return false;
    }
};

export const sendForgotPasswordOTPEmail = async (email: string, fullName: string, otp: string): Promise<boolean> => {
    const subject = 'Reset your Vidhik AI Lawyer password';
    const content = `
        <h2 style="color: #18181b; margin-top: 0; font-size: 20px;">Password Reset Request</h2>
        <p>Hello ${fullName || 'Advocate'},</p>
        <p>We received a request to reset the password for your Vidhik AI Lawyer account. Use the following 6-digit verification code:</p>
        <div style="background: #f4f4f5; border: 2px dashed #18181b; border-radius: 8px; padding: 18px; text-align: center; margin: 25px 0;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #18181b; display: inline-block;">
                ${otp}
            </span>
            <p style="margin: 6px 0 0 0; font-size: 12px; color: #52525b;">Valid for 10 minutes</p>
        </div>
        <p style="color: #64748b; font-size: 13px;">If you did not request a password reset, please ignore this email.</p>
    `;
    return sendEmail(email, subject, content);
};
