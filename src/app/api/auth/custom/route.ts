import { NextResponse } from 'next/server';
import { getUserByEmail, getUserByEmailAcrossTables, saveUser, UserDb, generateVikDashId, saveOtp, verifyOtp, logOtpRequest, checkOtpRateLimit } from '@/lib/auth-db';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';

// ============================================================
// SENDPULSE SMTP Configuration — Nodemailer Transport
// Free Tier: 12,000 emails/month (500/day)
// SMTP Docs: https://sendpulse.com/integrations/api/smtp
// ============================================================
let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
    if (!transporter) {
        const host = (process.env.SMTP_HOST || 'smtp-pulse.com').trim();
        const port = parseInt((process.env.SMTP_PORT || '587').trim(), 10);
        const user = (process.env.SMTP_USER || '').trim();
        const pass = (process.env.SMTP_PASSWORD || '').trim();

        // Diagnostic logging (safe — never logs full credentials)
        console.log(`[MAIL] SMTP_HOST: "${host}"`);
        console.log(`[MAIL] SMTP_PORT: ${port}`);
        console.log(`[MAIL] SMTP_USER: "${user}" (length: ${user.length})`);
        console.log(`[MAIL] SMTP_PASSWORD length: ${pass.length} chars`);

        if (!user || !pass) {
            throw new Error(
                "Missing SendPulse SMTP credentials. Please set SMTP_USER and SMTP_PASSWORD in Vercel environment variables, then redeploy."
            );
        }

        transporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass },
        });

        console.log(`[MAIL] SendPulse SMTP transporter initialized → ${host}:${port} as ${user}`);
    }
    return transporter;
}

// ============================================================
// EMAIL TEMPLATE 1: Registration OTP
// ============================================================
function buildRegistrationOtpEmail(userName: string, otp: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0; padding:0; background-color:#f4f4f5;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5; padding: 40px 0;">
        <tr><td align="center">
            <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
                
                <!-- Header Banner -->
                <tr><td style="background: linear-gradient(135deg, #0F0F0F 0%, #1a1a2e 50%, #16213e 100%); padding: 48px 40px; text-align:center;">
                    <h1 style="color:#ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:28px; font-weight:800; margin:0; letter-spacing:-0.5px;">VikDash</h1>
                    <p style="color:rgba(255,255,255,0.7); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:14px; margin:8px 0 0;">AI-Powered Marketing Intelligence</p>
                </td></tr>

                <!-- Body -->
                <tr><td style="padding: 40px;">
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:18px; color:#111; margin:0 0 8px; font-weight:600;">Welcome, ${userName}! 👋</p>
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:15px; color:#555; line-height:1.6; margin:0 0 32px;">
                        Thank you for signing up for VikDash. To complete your registration, please enter the one-time verification code below. This code expires in <strong style="color:#111;">2 minutes</strong>.
                    </p>

                    <!-- OTP Code -->
                    <div style="text-align:center; margin: 32px 0;">
                        <div style="display:inline-block; background: linear-gradient(135deg, #0F0F0F, #1a1a2e); padding: 20px 48px; border-radius:12px;">
                            <span style="font-family: 'Courier New', monospace; font-size:36px; font-weight:800; color:#ffffff; letter-spacing:12px;">${otp}</span>
                        </div>
                    </div>

                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:14px; color:#888; text-align:center; margin:24px 0 32px;">
                        Enter this code on the VikDash verification screen
                    </p>

                    <!-- CTA Button -->
                    <div style="text-align:center; margin: 32px 0;">
                        <a href="https://vikdash.com/login" style="display:inline-block; background:#FF0000; color:#fff; padding:14px 40px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:15px; font-weight:600; text-decoration:none; border-radius:40px;">Go to VikDash →</a>
                    </div>

                    <!-- Divider -->
                    <hr style="border:none; border-top:1px solid #eee; margin:32px 0;" />

                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:13px; color:#999; line-height:1.6; margin:0;">
                        If you didn't create a VikDash account, please ignore this email. No action is needed and your data remains secure.
                    </p>
                </td></tr>

                <!-- Footer -->
                <tr><td style="background:#f9f9fb; padding: 24px 40px; text-align:center; border-top:1px solid #eee;">
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:12px; color:#aaa; margin:0;">
                        &copy; ${new Date().getFullYear()} VikDash Analytics &middot; <a href="https://vikdash.com/privacy-policy" style="color:#888; text-decoration:underline;">Privacy Policy</a> &middot; <a href="https://vikdash.com/terms-of-service" style="color:#888; text-decoration:underline;">Terms</a>
                    </p>
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:11px; color:#bbb; margin:8px 0 0;">
                        support@vikdash.com
                    </p>
                </td></tr>

            </table>
        </td></tr>
    </table>
</body>
</html>`;
}

// ============================================================
// EMAIL TEMPLATE 2: Forgot Password OTP
// ============================================================
function buildForgotPasswordEmail(userName: string, otp: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0; padding:0; background-color:#f4f4f5;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5; padding: 40px 0;">
        <tr><td align="center">
            <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
                
                <!-- Header Banner -->
                <tr><td style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 48px 40px; text-align:center;">
                    <div style="width:56px; height:56px; background:rgba(255,255,255,0.15); border-radius:14px; display:inline-block; margin-bottom:16px; line-height:56px;">
                        <span style="font-size:28px;">&#128274;</span>
                    </div>
                    <h1 style="color:#ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:24px; font-weight:700; margin:0;">Password Reset Request</h1>
                </td></tr>

                <!-- Body -->
                <tr><td style="padding: 40px;">
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:16px; color:#111; margin:0 0 8px; font-weight:600;">Hi ${userName},</p>
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:15px; color:#555; line-height:1.6; margin:0 0 32px;">
                        We received a request to reset the password for your VikDash account. Use the verification code below to set a new password. This code is valid for <strong style="color:#111;">2 minutes</strong>.
                    </p>

                    <!-- OTP Code -->
                    <div style="text-align:center; margin: 32px 0;">
                        <div style="display:inline-block; background: linear-gradient(135deg, #e74c3c, #c0392b); padding: 20px 48px; border-radius:12px;">
                            <span style="font-family: 'Courier New', monospace; font-size:36px; font-weight:800; color:#ffffff; letter-spacing:12px;">${otp}</span>
                        </div>
                    </div>

                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:14px; color:#888; text-align:center; margin:24px 0 32px;">
                        Enter this code on the password reset screen
                    </p>

                    <!-- CTA Button -->
                    <div style="text-align:center; margin: 32px 0;">
                        <a href="https://vikdash.com/login" style="display:inline-block; background:#111; color:#fff; padding:14px 40px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:15px; font-weight:600; text-decoration:none; border-radius:40px;">Reset My Password &rarr;</a>
                    </div>

                    <!-- Divider -->
                    <hr style="border:none; border-top:1px solid #eee; margin:32px 0;" />

                    <!-- Security Notice -->
                    <div style="background:#fff8f0; border-left: 4px solid #f39c12; padding:16px 20px; border-radius:0 8px 8px 0; margin-bottom:24px;">
                        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:13px; color:#7d6608; margin:0; line-height:1.5;">
                            <strong>Security Notice:</strong> If you did not request this password reset, please ignore this email. Your current password will remain unchanged and your account is secure.
                        </p>
                    </div>

                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:13px; color:#999; line-height:1.6; margin:0;">
                        Need help? Contact us at <a href="mailto:support@vikdash.com" style="color:#555;">support@vikdash.com</a>
                    </p>
                </td></tr>

                <!-- Footer -->
                <tr><td style="background:#f9f9fb; padding: 24px 40px; text-align:center; border-top:1px solid #eee;">
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:12px; color:#aaa; margin:0;">
                        &copy; ${new Date().getFullYear()} VikDash Analytics &middot; <a href="https://vikdash.com/privacy-policy" style="color:#888; text-decoration:underline;">Privacy Policy</a> &middot; <a href="https://vikdash.com/terms-of-service" style="color:#888; text-decoration:underline;">Terms</a>
                    </p>
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size:11px; color:#bbb; margin:8px 0 0;">
                        support@vikdash.com
                    </p>
                </td></tr>

            </table>
        </td></tr>
    </table>
</body>
</html>`;
}

// ============================================================
// SEND EMAIL (unified sender for both templates)
// ============================================================
async function sendEmail(to: string, otp: string, type: 'register' | 'forgot', name?: string) {
    const mailer = getTransporter();
    const userName = name || 'there';

    const subjectLine = type === 'register'
        ? "VikDash — Verify your email to get started"
        : "VikDash — Reset your password";

    const htmlContent = type === 'register'
        ? buildRegistrationOtpEmail(userName, otp)
        : buildForgotPasswordEmail(userName, otp);

    const fromEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || 'support@vikdash.com';
    const fromName = process.env.SMTP_FROM_NAME || 'VikDash';

    const info = await mailer.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to,
        subject: subjectLine,
        text: type === 'register'
            ? `Welcome to VikDash! Your OTP is: ${otp}. It expires in 2 minutes.`
            : `Your VikDash password reset OTP is: ${otp}. It expires in 2 minutes.`,
        html: htmlContent,
    });

    console.log("==========================================");
    console.log(`[MAIL] ${type.toUpperCase()} EMAIL SENT via Brevo SMTP`);
    console.log(`[MAIL] To: ${to}`);
    console.log(`[MAIL] Subject: ${subjectLine}`);
    console.log(`[MAIL] Message ID: ${info.messageId}`);
    console.log("==========================================");
}

// ============================================================
// AUTH API ROUTE — POST Handler
// ============================================================
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { action } = body;

        console.log(`[AUTH] Action: ${action}`);

        // ── REGISTER (Create Account → Send OTP) ─────────
        if (action === 'register') {
            const { name, email, password, jobRole } = body;
            const existing = await getUserByEmail(email);

            if (existing) {
                if (existing.is_verified && existing.password_hash) {
                    return NextResponse.json({ error: 'Email already exists. Please sign in.' }, { status: 400 });
                }
            }

            const rateLimit = await checkOtpRateLimit(email);
            if (!rateLimit.allowed) {
                return NextResponse.json({ error: `Too many attempts. Please try again in ${rateLimit.waitMinutes} minute(s).` }, { status: 429 });
            }

            // Generate 6-digit OTP
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            await saveOtp(email, otpCode, 'register');

            // Send registration OTP email via Brevo
            await sendEmail(email, otpCode, 'register', name || existing?.name);
            await logOtpRequest(email);

            // Hash password with bcrypt
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            if (!existing) {
                const newUser: UserDb = {
                    id: generateVikDashId(email),
                    name,
                    email,
                    jobRole,
                    password_hash: hashedPassword,
                    provider: 'local',
                    is_verified: false,
                    created_at: new Date().toISOString(),
                    referral_code: Math.random().toString(36).substring(2, 10).toLowerCase(),
                    referral_credits: 0,
                    plan: 'free'
                };
                await saveUser(newUser);
            } else {
                existing.name = name;
                existing.jobRole = jobRole;
                existing.password_hash = hashedPassword;
                await saveUser(existing);
            }

            return NextResponse.json({ success: true, message: 'OTP sent to email.' });
        }

        // ── PRE-LOGIN VALIDATION ─────────────────────────
        // NextAuth v5 hides specific error messages, so we pre-validate to show UI errors
        else if (action === 'pre_login') {
            const { email, password } = body;

            if (email === 'demo@wedash.com' && password === 'wedashdemo') {
                return NextResponse.json({ success: true });
            }

            const { user: existing, source } = await getUserByEmailAcrossTables(email);

            if (!existing) {
                return NextResponse.json({ error: 'No account found with this email address. Please create an account first.' }, { status: 400 });
            }
            if (!existing.is_verified) {
                return NextResponse.json({ error: 'Your email is not verified yet. Please sign up again to receive a new OTP.' }, { status: 400 });
            }
            if (!existing.password_hash) {
                return NextResponse.json({ error: `Account registered via ${existing.provider || 'Google'}. Please use that method.` }, { status: 400 });
            }

            const isValid = await bcrypt.compare(password, existing.password_hash);
            if (!isValid) {
                return NextResponse.json({ error: 'Incorrect password. Please try again or click "Forgot password?" to reset it.' }, { status: 400 });
            }

            return NextResponse.json({ success: true });
        }

        // ── VERIFY REGISTRATION OTP ───────────────────────
        else if (action === 'verify_register') {
            const { email, otp } = body;
            const isValid = await verifyOtp(email, otp, 'register');

            if (!isValid) {
                return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
            }

            const user = await getUserByEmail(email);
            if (user) {
                user.is_verified = true;
                await saveUser(user);
            }

            // Return autoLogin flag so the frontend knows to sign in and redirect immediately
            return NextResponse.json({ success: true, autoLogin: true, message: 'Account verified successfully.' });
        }

        // ── FORGOT PASSWORD (Send OTP) ────────────────────
        // Checks BOTH 'users' table (manual signups) and 'vikdash_users' table (Google OAuth users)
        else if (action === 'forgot') {
            const { email } = body;

            // Search across both tables to find the account
            const { user: existingUser, source } = await getUserByEmailAcrossTables(email);

            if (!existingUser) {
                return NextResponse.json({ error: 'Account not found. Please check your email address or create a new account.' }, { status: 400 });
            }

            // If user was found in vikdash_users (Google OAuth) but not in 'users' table,
            // create a record in the 'users' table so they can set a password for manual login too
            if (source === 'vikdash_users') {
                const localUser = await getUserByEmail(email);
                if (!localUser) {
                    // Create a 'users' table entry for this Google-authenticated user
                    const newUser: UserDb = {
                        id: generateVikDashId(email),
                        name: existingUser.name,
                        email: existingUser.email,
                        jobRole: existingUser.jobRole || '',
                        provider: existingUser.provider || 'google',
                        is_verified: true, // Google accounts are pre-verified
                        created_at: existingUser.created_at || new Date().toISOString(),
                        referral_code: existingUser.referral_code || Math.random().toString(36).substring(2, 10).toLowerCase(),
                        referral_credits: existingUser.referral_credits || 0,
                        plan: existingUser.plan || 'free'
                    };
                    await saveUser(newUser);
                    console.log(`[AUTH] Created 'users' record for Google OAuth user: ${email}`);
                }
            }

            const rateLimit = await checkOtpRateLimit(email);
            if (!rateLimit.allowed) {
                return NextResponse.json({ error: `Too many attempts. Please try again in ${rateLimit.waitMinutes} minute(s).` }, { status: 429 });
            }

            // Generate 6-digit OTP
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            await saveOtp(email, otpCode, 'forgot');

            // Send forgot password email via SMTP
            await sendEmail(email, otpCode, 'forgot', existingUser.name);
            await logOtpRequest(email);

            console.log(`[AUTH] Forgot password OTP sent to ${email} (found in: ${source})`);
            return NextResponse.json({ success: true, message: 'OTP sent for password reset.' });
        }

        // ── VERIFY FORGOT PASSWORD OTP ────────────────────
        else if (action === 'verify_forgot') {
            const { email, otp } = body;
            const isValid = await verifyOtp(email, otp, 'forgot');
            if (!isValid) {
                return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
            }
            return NextResponse.json({ success: true, message: 'OTP verified. Please set new password.' });
        }

        // ── VERIFY OTP + RESET PASSWORD (combined) ────────
        else if (action === 'verify_and_reset') {
            const { email, otp, newPassword } = body;

            const isValid = await verifyOtp(email, otp, 'forgot');
            if (!isValid) {
                return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
            }

            // Check users table first, then vikdash_users as fallback
            let existing = await getUserByEmail(email);
            if (!existing) {
                // Try cross-table lookup and create users record if needed
                const { user: crossUser, source } = await getUserByEmailAcrossTables(email);
                if (!crossUser) return NextResponse.json({ error: 'User not found.' }, { status: 400 });

                if (source === 'vikdash_users') {
                    // Create users table record for this Google OAuth user
                    const newUser: UserDb = {
                        id: generateVikDashId(email),
                        name: crossUser.name,
                        email: crossUser.email,
                        jobRole: crossUser.jobRole || '',
                        provider: crossUser.provider || 'google',
                        is_verified: true,
                        created_at: crossUser.created_at || new Date().toISOString(),
                        referral_code: crossUser.referral_code || Math.random().toString(36).substring(2, 10).toLowerCase(),
                        referral_credits: crossUser.referral_credits || 0,
                        plan: crossUser.plan || 'free'
                    };
                    await saveUser(newUser);
                    existing = newUser;
                } else {
                    existing = crossUser;
                }
            }

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(newPassword, salt);
            existing.password_hash = hashedPassword;
            existing.is_verified = true; // Ensure account is verified when password is reset
            await saveUser(existing);

            return NextResponse.json({ success: true, message: 'Password updated successfully.' });
        }

        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });

    } catch (e: any) {
        console.error('[AUTH] Raw Error:', e);
        const rawMessage = e.message || 'Internal server error.';

        // Debug: Log which env vars are present (not their values)
        console.error('[AUTH] ENV CHECK → SMTP_HOST:', !!process.env.SMTP_HOST, '| SMTP_USER:', !!process.env.SMTP_USER, '| SMTP_PASSWORD:', !!process.env.SMTP_PASSWORD, '| SMTP_FROM_EMAIL:', !!process.env.SMTP_FROM_EMAIL);

        let errorMessage = rawMessage;
        if (rawMessage.includes('Missing') || rawMessage.includes('EAUTH') || rawMessage.includes('ECONNREFUSED') || rawMessage.includes('Invalid login') || rawMessage.includes('ESOCKET')) {
            errorMessage = `Email service error: ${rawMessage}. Please verify your SendPulse SMTP credentials (SMTP_USER and SMTP_PASSWORD) in Vercel environment variables and redeploy.`;
        }
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}
