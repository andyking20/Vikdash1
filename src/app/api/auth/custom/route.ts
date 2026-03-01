import { NextResponse } from 'next/server';
import { getUserByEmail, saveUser, UserDb, generateVikDashId, saveOtp, verifyOtp, logOtpRequest, checkOtpRateLimit } from '@/lib/auth-db';
import bcrypt from 'bcryptjs';
import Mailjet from 'node-mailjet';

// Mailjet REST API Config
let mailjetClient: any = null;

async function sendEmail(to: string, otp: string, type: 'register' | 'forgot', name?: string) {
    if (!mailjetClient) {
        const apiKey = process.env.MAILJET_API_KEY || "242d70c9de3fe09ac8b9f9115f6757df";
        const apiSecret = process.env.MAILJET_SECRET_KEY || process.env.SMTP_PASSWORD;

        if (!apiSecret) {
            throw new Error("Missing Mailjet Secret Key. Please add MAILJET_SECRET_KEY dynamically to Vercel and Redeploy.");
        }

        mailjetClient = Mailjet.apiConnect(apiKey, apiSecret);
    }

    const userName = name || 'there';
    let subjectLine = "VikDash - Your Verification OTP Code";
    let htmlContent = "";

    if (type === 'register') {
        subjectLine = "Welcome to VikDash! Complete your registration";
        htmlContent = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #111;">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="font-size: 32px; font-weight: 800; margin: 0;">VikDash</h1>
            </div>
            
            <div style="background: linear-gradient(135deg, #FF0000, #833AB4); border-radius: 12px; padding: 60px 20px; text-align: center; margin-bottom: 40px; color: white;">
                <div style="width: 60px; height: 60px; background: rgba(255,255,255,0.2); border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-size: 32px; font-weight: bold; margin-bottom: 16px;">
                    V
                </div>
            </div>

            <p style="font-size: 16px;">Hi ${userName},</p>
            <p style="font-size: 16px;">Welcome to VikDash!</p>
            <p style="font-size: 16px; margin-bottom: 30px; line-height: 1.5;">To help you get started, please confirm your email address using the one-time verification code below. This code is valid for <strong>2 minutes</strong>.</p>
            
            <div style="text-align: center; margin: 40px 0;">
                <span style="display: inline-block; background-color: #222; color: #fff; padding: 16px 32px; border-radius: 12px; font-size: 32px; font-weight: 800; letter-spacing: 8px;">${otp}</span>
            </div>

            <p style="font-size: 16px; line-height: 1.5; margin-bottom: 30px;">Once verified, you'll be able to securely connect your platforms and let Marko analyze your marketing data!</p>

            <div style="text-align: center; margin: 40px 0;">
                <a href="https://vikdash.com/login" style="background-color: #111; color: #fff; padding: 14px 32px; text-decoration: none; border-radius: 30px; font-weight: bold; font-size: 16px; display: inline-block;">Get started</a>
            </div>

            <p style="font-size: 16px; margin-bottom: 8px;">We're here to help if you have any questions. You can:</p>
            <ul style="font-size: 16px; margin-bottom: 30px; line-height: 1.5;">
                <li>reach us securely via <strong>support@vikdash.com</strong></li>
                <li>explore our documentation for API limitations and features</li>
            </ul>

            <p style="font-size: 16px; margin-bottom: 30px;">Happy building!</p>
            <p style="font-size: 16px; color: #555;">VikDash team</p>
        </div>
        `;
    } else {
        subjectLine = "VikDash - Reset your password";
        htmlContent = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #111;">
            <div style="text-align: center; margin-bottom: 40px;">
                <h1 style="font-size: 32px; font-weight: 800; margin: 0;">VikDash</h1>
            </div>

            <p style="font-size: 16px;">Hi ${userName},</p>
            <p style="font-size: 16px; line-height: 1.5; margin-bottom: 30px;">We received a request to reset the password for your VikDash account securely.</p>
            
            <p style="font-size: 16px; margin-bottom: 30px;">Please enter the verification code below to proceed. This code is valid for <strong>2 minutes</strong>.</p>
            
            <div style="text-align: center; margin: 40px 0;">
                <span style="display: inline-block; background-color: #222; color: #fff; padding: 16px 32px; border-radius: 12px; font-size: 32px; font-weight: 800; letter-spacing: 8px;">${otp}</span>
            </div>

            <p style="font-size: 15px; color: #666; line-height: 1.5; margin-top: 40px; padding-top: 30px; border-top: 1px solid #eaeaea;">If you did not make this request, please ignore this email. Your account remains completely secure and no changes have been made.</p>

            <p style="font-size: 16px; color: #555; margin-top: 30px;">VikDash team</p>
        </div>
        `;
    }

    const requestPayload = {
        Messages: [
            {
                From: {
                    Email: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || 'support@vikdash.com',
                    Name: process.env.SMTP_FROM_NAME || 'VikDash Support'
                },
                To: [
                    {
                        Email: to,
                        Name: userName
                    }
                ],
                Subject: subjectLine,
                TextPart: `Your OTP is: ${otp}. It expires in 2 minutes.`,
                HTMLPart: htmlContent
            }
        ]
    };

    const request = await mailjetClient
        .post('send', { version: 'v3.1' })
        .request(requestPayload);

    console.log("==========================================");
    console.log("OTP EMAIL SENT SUCCESSFULLY VIA MAILJET NATIVE API");
    console.log("Message sent to: %s", to);
    if (request.body && request.body.Messages && request.body.Messages[0]) {
        console.log("Status: %s", request.body.Messages[0].Status);
        console.log("Message ID: %s", request.body.Messages[0].To[0].MessageID);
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
            await sendEmail(email, otpCode, 'register', name || existing?.name);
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
            await sendEmail(email, otpCode, 'forgot', existing.name);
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
        // Explicitly format Mailjet missing credentials error
        let errorMessage = e.message || 'Internal server error.';
        if (errorMessage.includes('Missing credentials') || errorMessage.includes('API_SECRET is required') || errorMessage.includes('Missing Mailjet Secret')) {
            errorMessage = 'Mail server configuration failed: Missing Mailjet Secret Key. Please add MAILJET_SECRET_KEY dynamically to Vercel and Redeploy.';
        }
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}
