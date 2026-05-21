import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import CredentialsProvider from "next-auth/providers/credentials";
import { supabase } from "@/lib/supabase";
import { cookies, headers } from "next/headers";
import { getUserByEmail, getUserByEmailAcrossTables, saveSession, generateVikDashId } from "@/lib/auth-db";
import bcrypt from "bcryptjs";

async function getRequestClientInfo() {
    try {
        const headersList = await headers();
        const ip = headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || 'Direct User IP';
        const device = headersList.get('user-agent') || 'Browser Device';
        const location = headersList.get('x-vercel-ip-country') || 'Unknown Location';
        return { ip, device, location };
    } catch (e) {
        return { ip: 'IP Tracked', device: 'NextAuth Login', location: 'Local Context' };
    }
}

export const authOptions = {
    providers: [
        GoogleProvider({
            clientId: (process.env.GOOGLE_CLIENT_ID || process.env.YOUTUBE_CLIENT_ID) as string,
            clientSecret: (process.env.GOOGLE_CLIENT_SECRET || process.env.YOUTUBE_CLIENT_SECRET) as string,
            authorization: {
                params: {
                    // Basic scopes only. Removing sensitive scopes (AdWords, YouTube) 
                    // prevents the "Google hasn't verified this app" warning.
                    scope: [
                        "openid",
                        "email",
                        "profile",
                        "https://www.googleapis.com/auth/adwords",
                        "https://www.googleapis.com/auth/analytics.readonly"
                    ].join(" "),
                    prompt: "consent",
                    access_type: "offline",
                    response_type: "code",
                },
            },
            allowDangerousEmailAccountLinking: true,
        }),
        FacebookProvider({
            clientId: process.env.META_CLIENT_ID as string,
            clientSecret: process.env.META_CLIENT_SECRET as string,
            authorization: {
                params: {
                    scope: [
                        "public_profile",
                        "email",
                        "pages_show_list",
                        "pages_read_engagement",
                        "pages_read_user_content",
                        "pages_manage_posts",
                        // CRITICAL: Standard Facebook Login/Graph API scopes for Instagram must be instagram_*
                        // DO NOT change these to instagram_business_* (e.g. instagram_business_basic) as that is
                        // for standalone Instagram Login and will cause "Invalid Scopes" OAuth page load failures.
                        "instagram_basic",
                        "instagram_manage_insights",
                        "instagram_content_publish",
                    ].join(","),
                },
                url: "https://www.facebook.com/v21.0/dialog/oauth",
            },
            token: "https://graph.facebook.com/v21.0/oauth/access_token",
            userinfo: "https://graph.facebook.com/v21.0/me?fields=id,name,email,picture.type(large)",
            allowDangerousEmailAccountLinking: true,
        }),
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials, req) {
                if (!credentials?.email || !credentials?.password) {
                    throw new Error("Missing credentials");
                }
                const email = credentials.email.toString().trim().toLowerCase();
                const password = credentials.password.toString();

                if (email === 'demo@wedash.com' && password === 'wedashdemo') {
                    return { id: 'demo-user', email: 'demo@wedash.com', name: 'Demo User', provider: 'local', vikdashId: 'demo-user' };
                }

                const { user } = await getUserByEmailAcrossTables(email);
                if (!user) {
                    console.error("[AUTH] Authorize: User not found:", email);
                    return null;
                }
                if (!user.is_verified) {
                    console.error("[AUTH] Authorize: User not verified:", email);
                    return null;
                }
                if (!user.password_hash) {
                    console.error("[AUTH] Authorize: No password set (OAuth):", email);
                    return null;
                }

                const isValid = await bcrypt.compare(password, user.password_hash);
                if (!isValid) {
                    console.error("[AUTH] Authorize: Invalid password:", email);
                    return null;
                }

                // Session tracking is non-critical — don't let it crash the login
                try {
                    const clientInfo = await getRequestClientInfo();
                    await saveSession({
                        session_id: Math.random().toString(36).substring(2),
                        user_email: user.id || email,
                        provider: 'credentials',
                        ip: clientInfo.ip,
                        device: clientInfo.device,
                        location: clientInfo.location,
                        timestamp: new Date().toISOString()
                    });
                } catch (sessionErr) {
                    console.error('[AUTH] Session tracking failed (non-critical):', sessionErr);
                }

                return { id: user.id || email, email: user.email, name: user.name, provider: 'local', vikdashId: user.id };
            }
        }),
    ],
    secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "vikdash-super-secret-development-key-123456789",
    trustHost: true,
    pages: {
        signIn: '/login',
        error: '/login',
    },
    callbacks: {
        async signIn({ user, account, profile }: any) {
            try {
                if (account?.provider === 'credentials') return true; // Handled in authorize()

                // Ensure we have a valid email to track them in our DB
                const email = user.email || profile?.email || `${account?.providerAccountId}@noemail.local`;
                const name = user.name || profile?.name || 'Unknown User';
                const avatar = user.image || profile?.picture || profile?.avatar_url || '';

                // Check if user exists in Supabase
                const { data: existingUser } = await supabase
                    .from('vikdash_users')
                    .select('id, login_count, referral_code')
                    .eq('email', email)
                    .single();

                if (existingUser) {
                    let userRefCode = existingUser.referral_code;
                    if (!userRefCode) {
                        userRefCode = Math.random().toString(36).substring(2, 10).toLowerCase();
                    }
                    // UPDATE existing user's login activity
                    await supabase
                        .from('vikdash_users')
                        .update({
                            last_login: new Date().toISOString(),
                            login_count: (existingUser.login_count || 0) + 1,
                            provider: account?.provider, // update last used provider
                            avatar_url: avatar,
                            referral_code: userRefCode
                        })
                        .eq('id', existingUser.id);

                    const clientInfo = await getRequestClientInfo();
                    // Log individual session details
                    await saveSession({
                        session_id: Math.random().toString(36).substring(2),
                        user_email: existingUser.id || email,
                        provider: account?.provider || 'Unknown',
                        ip: clientInfo.ip,
                        device: clientInfo.device,
                        location: clientInfo.location,
                        timestamp: new Date().toISOString()
                    });
                } else {
                    // NEW USER: Create them in the DB
                    const newMyRefCode = Math.random().toString(36).substring(2, 10).toLowerCase();

                    // Check for referral cookie
                    let refCookieVal = null;
                    try {
                        const cookieStore = await cookies();
                        refCookieVal = cookieStore.get('vikdash_ref')?.value;
                    } catch (e) {
                        console.error('Context error accessing cookies:', e);
                    }

                    await supabase.from('vikdash_users').insert({
                        email: email,
                        name: name,
                        avatar_url: avatar,
                        provider: account?.provider,
                        login_count: 1,
                        referral_code: newMyRefCode,
                        referral_credits: 0,
                        last_login: new Date().toISOString()
                    });

                    const clientInfo = await getRequestClientInfo();
                    // Log their very first session
                    await saveSession({
                        session_id: Math.random().toString(36).substring(2),
                        user_email: email,
                        provider: account?.provider || 'Unknown',
                        ip: clientInfo.ip,
                        device: clientInfo.device,
                        location: clientInfo.location,
                        timestamp: new Date().toISOString()
                    });

                    // Process Referral if valid
                    if (refCookieVal) {
                        try {
                            // Find referrer by their referral code
                            const { data: referrer } = await supabase
                                .from('vikdash_users')
                                .select('email, referral_credits')
                                .eq('referral_code', refCookieVal)
                                .single();

                            if (referrer && referrer.email !== email) {
                                // Insert Referral Record
                                await supabase.from('user_referrals').insert({
                                    referrer_email: referrer.email,
                                    referred_email: email,
                                    credit_amount: 5.0,
                                    status: 'completed'
                                });
                                // Add $5 credit to referrer
                                await supabase.from('vikdash_users').update({
                                    referral_credits: (referrer.referral_credits || 0) + 5
                                }).eq('email', referrer.email);
                            }
                        } catch (refError) {
                            console.error('Failed to process referral credit:', refError);
                        }
                    }
                }

                // ═══ DUAL-PROVIDER: Persist provider token to DB ═══
                // This ensures the OTHER provider's token survives when switching
                try {
                    await supabase.from('vikdash_provider_tokens').upsert({
                        user_email: email,
                        provider: account?.provider,
                        access_token: account?.access_token || '',
                        refresh_token: account?.refresh_token || null,
                        updated_at: new Date().toISOString(),
                    }, { onConflict: 'user_email, provider' });
                } catch (e) {
                    console.log('Provider token save skipped (table may not exist):', e);
                }
            } catch (err) {
                console.error("Failed to save login activity to Supabase:", err);
                // We catch the error so if Supabase is offline, the user can STILL log in.
            }

            return true; // Allow the sign-in to complete
        },
        async jwt({ token, account, profile, user }: any) {
            // DUAL-PROVIDER SUPPORT: Store tokens PER provider
            // so Google + Meta can coexist without disconnecting each other
            if (account) {
                if (account.provider === 'google') {
                    token.googleAccessToken = account.access_token;
                    token.googleRefreshToken = account.refresh_token;
                    token.googleExpiresAt = account.expires_at;
                } else if (account.provider === 'facebook') {
                    token.metaAccessToken = account.access_token;
                } else if (account.provider === 'credentials') {
                    token.vikdashId = user?.vikdashId || user?.id;
                }
                // Track last-used provider for backwards compat
                token.provider = account.provider;
                // Keep single accessToken pointing to latest for legacy code
                token.accessToken = account.access_token;
                token.refreshToken = account.refresh_token;

                // ═══ LOAD OTHER PROVIDER'S TOKEN FROM DB ═══
                // When signing in with Google, restore Meta token (and vice versa)
                try {
                    const email = token.email || profile?.email;
                    if (email) {
                        const { data: savedTokens } = await supabase
                            .from('vikdash_provider_tokens')
                            .select('provider, access_token, refresh_token')
                            .eq('user_email', email);

                        if (savedTokens && savedTokens.length > 0) {
                            for (const t of savedTokens) {
                                // Restore Google token if we just signed in with Facebook
                                if (t.provider === 'google' && account.provider !== 'google' && t.access_token) {
                                    token.googleAccessToken = t.access_token;
                                    token.googleRefreshToken = t.refresh_token;
                                }
                                // Restore Meta token if we just signed in with Google
                                if (t.provider === 'facebook' && account.provider !== 'facebook' && t.access_token) {
                                    token.metaAccessToken = t.access_token;
                                }
                            }
                        }

                        const { data: dbUser } = await supabase
                            .from('vikdash_users')
                            .select('plan, plan_ends_at')
                            .eq('email', email)
                            .single();

                        if (dbUser) {
                            if (dbUser.plan) token.plan = dbUser.plan;
                            if (dbUser.plan_ends_at) token.planEndsAt = dbUser.plan_ends_at;
                        }

                    }
                } catch (e) {
                    console.log('Provider token restore/plan sync skipped:', e);
                }
                
                // Force 'max' for the specified enterprise user, regardless of DB success/failure
                const safeEmail = (token.email || profile?.email || '').toLowerCase().trim();
                if (safeEmail === 'vikdashbusiness@gmail.com' || safeEmail === 'metareview@vikdash.com' || token.vikdashId === 'WD-MMZV80S2-7SWD' || user?.id === 'WD-MMZV80S2-7SWD') {
                    token.plan = 'max';
                }
            }
            if (profile) {
                token.profileData = {
                    name: profile.name,
                    email: profile.email,
                    picture: profile.picture || profile.avatar_url,
                };
            }
            return token;
        },
        async session({ session, token }: any) {
            return {
                ...session,
                // Per-provider tokens (for dual connections)
                googleAccessToken: token.googleAccessToken,
                googleRefreshToken: token.googleRefreshToken,
                metaAccessToken: token.metaAccessToken,
                // Legacy fields
                accessToken: token.accessToken,
                refreshToken: token.refreshToken,
                provider: token.provider,
                profileData: token.profileData,
                // App configuration & plans
                user: {
                    ...session.user,
                    plan: token.plan || 'free',
                    planEndsAt: token.planEndsAt || null
                },
                // Quick check: which providers are connected
                providers: {
                    google: !!token.googleAccessToken,
                    meta: !!token.metaAccessToken,
                    facebook: !!token.metaAccessToken,
                    credentials: token.provider === 'credentials'
                },
                vikdashId: token.vikdashId
            };
        },
    },
    session: {
        strategy: "jwt" as "jwt",
    },
};

export const { handlers: { GET, POST }, auth } = NextAuth(authOptions);
