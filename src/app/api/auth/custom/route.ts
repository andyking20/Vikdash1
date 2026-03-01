import { NextResponse } from 'next/server';
import { getUserByEmail, saveUser, UserDb, generateVikDashId, saveOtp, verifyOtp, logOtpRequest, checkOtpRateLimit } from '@/lib/auth-db';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';

// Real SMTP Config (Zoho Mail, Resend, Sendgrid, etc.)
let transporter: nodemailer.Transporter | null = null;

async function sendEmail(to: string, otp: string) {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || "in-v3.mailjet.com",
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: process.env.SMTP_PORT === "465",
            auth: {
                user: process.env.SMTP_USER || process.env.MAILJET_API_KEY,
                pass: process.env.SMTP_PASSWORD || process.env.MAILJET_SECRET_KEY,
            },
        });
    }

    const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px;">
        <h2 style="color: #ff3333; text-align: center; margin-bottom: 30px;">VikDash Support Admin</h2>
        <p style="color: #333; font-size: 16px;">Hello,</p>
        <p style="color: #555; font-size: 16px; line-height: 1.5;">Please use the verification code below to confirm your request. This code is valid for 2 minutes.</p>
        <div style="background-color: #f9f9f9; border-radius: 8px; padding: 24px; text-align: center; margin: 30px 0; border: 1px dashed #ccc;">
            <span style="font-size: 36px; font-weight: bold; letter-spacing: 6px; color: #111;">${otp}</span>
        </div>
        <p style="color: #555; font-size: 14px;">If you did not request this code, please ignore this email to ensure your account remains secure.</p>
        <hr style="border: none; border-top: 1px solid #eaeaea; margin: 30px 0;" />
        <p style="color: #888; font-size: 14px;">Thanks & Regards,<br/><strong style="color: #333;">VikDash Support Team</strong></p>
    </div>
    `;

    const info = await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME || 'VikDash Support Admin'}" <${process.env.SMTP_USER || 'support@vikdash.com'}>`, // sender address
        to, // list of receivers
        subject: "VikDash - Your Verification OTP Code", // Subject line
        text: `Your OTP is: ${otp}. It expires in 2 minutes.`, // plain text body
        html: htmlContent, // html body
    });

    console.log("==========================================");
    console.log("OTP EMAIL SENT SUCCESSFULLY VIA SECURE SMTP");
    console.log("Message sent to: %s", to);
    if (info.messageId) {
        console.log("Message ID: %s", info.messageId);
    }
    console.log("==========================================");
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { action } = body;

        console.log(`[AUTH CUSTOM ROUTE] Action called: ${action}`);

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

            // Generate OTP
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            await saveOtp(email, otpCode, 'register');

            // Send Email securely
            await sendEmail(email, otpCode);
            await logOtpRequest(email);

            // Hash Password natively with bcrypt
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
                // Update unverified user's new password/data
                existing.name = name;
                existing.jobRole = jobRole;
                existing.password_hash = hashedPassword;
                await saveUser(existing);
            }

            return NextResponse.json({ success: true, message: 'OTP sent to email.' });
        }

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

            return NextResponse.json({ success: true, message: 'Account verified successfully.' });
        }

        else if (action === 'forgot') {
            const { email } = body;
            const existing = await getUserByEmail(email);
            if (!existing) {
                return NextResponse.json({ error: 'Account not found.' }, { status: 400 });
            }

            const rateLimit = await checkOtpRateLimit(email);
            if (!rateLimit.allowed) {
                return NextResponse.json({ error: `Too many attempts. Please try again in ${rateLimit.waitMinutes} minute(s).` }, { status: 429 });
            }

            // Generate OTP
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            await saveOtp(email, otpCode, 'forgot');

            // Send Email securely
            await sendEmail(email, otpCode);
            await logOtpRequest(email);

            return NextResponse.json({ success: true, message: 'OTP sent for password reset.' });
        }

        else if (action === 'verify_forgot') {
            const { email, otp } = body;
            const isValid = await verifyOtp(email, otp, 'forgot');
            if (!isValid) {
                return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
            }
            // Once OTP verified, we send a temporary reset token to allow password change, or just allow the client to send the new password right away. 
            // In a highly secure system, we issue a time-limited token. For simplicity, we just verify the OTP and the client must immediately submit 'reset' with the SAME OTP.
            return NextResponse.json({ success: true, message: 'OTP verified. Please set new password.' });
        }

        else if (action === 'reset') {
            const { email, otp, newPassword } = body;
            // The client MUST pass the OTP again which must still be valid.
            // Wait, we delete the OTP upon verification in 'verify_forgot'. 
            // Let's modify verifyOtp to not delete if we want, OR we can just do verification and reset in ONE step.
            // The client does Verification -> gets OK -> User enters new password -> Submits reset.
            // Let's just issue a quick short-term code back, OR combine them. Let's combine them natively for robust security:
            // "once the OTP has been confirmed... we ask them for change the password" so verify FIRST.
            // Since verify deletes the OTP, we will generate a temporary reset token and return it.
            // But wait, the user says "Once the person has been again asked the OTP, we ask them for change the password". 
            // We can just add a simple action that verifies OTP AND resets password in one go from the UI.
            return NextResponse.json({ error: 'Use verify_and_reset instead.' }, { status: 400 });
        }

        else if (action === 'verify_and_reset') {
            const { email, otp, newPassword } = body;

            // To be secure, the client hits this directly with OTP and new password, OR
            // hits verify_forgot, and then hits this with OTP (if I edit verifyOtp to not delete).
            // Actually, verifyOtp currently deletes the OTP. So the client MUST collect the new password BEFORE verifying the OTP.
            const isValid = await verifyOtp(email, otp, 'forgot');
            if (!isValid) {
                return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
            }

            const existing = await getUserByEmail(email);
            if (!existing) return NextResponse.json({ error: 'User not found.' }, { status: 400 });

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(newPassword, salt);
            existing.password_hash = hashedPassword;
            await saveUser(existing);

            return NextResponse.json({ success: true, message: 'Password updated successfully.' });
        }

        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });

    } catch (e: any) {
        console.error('API Error:', e);
        return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
    }
}
