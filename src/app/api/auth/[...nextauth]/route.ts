import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import { supabase } from "@/lib/supabase";
import { cookies } from "next/headers";

export const authOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
            authorization: {
                params: {
                    // All Google scopes needed for VikDash
                    // The "adwords" scope is restricted and will show a 
                    // "Google hasn't verified this app" warning — users just 
                    // click "Advanced → Continue" to proceed (normal for dev mode)
                    scope: [
                        "openid",
                        "email",
                        "profile",
                        // YouTube Data API
                        "https://www.googleapis.com/auth/youtube.readonly",
                        // Google Analytics 4 Data API
                        "https://www.googleapis.com/auth/analytics.readonly",
                        // Google Ads API — requires developer token (stored in .env.local)
                        "https://www.googleapis.com/auth/adwords",
                    ].join(" "),
                    prompt: "consent",
                    access_type: "offline",
                    response_type: "code",
                },
            },
            allowDangerousEmailAccountLinking: true,
        }),
        FacebookProvider({
            clientId: process.env.FACEBOOK_CLIENT_ID as string,
            clientSecret: process.env.FACEBOOK_CLIENT_SECRET as string,
            authorization: {
                params: {
                    // Meta scopes — basic ones work immediately
                    // Advanced ones (pages, instagram, ads) need Meta App Review
                    scope: [
                        "email",
                        "public_profile",
                        // "pages_show_list",
                        // "pages_read_engagement",
                        // "read_insights",
                        // "instagram_basic",
                        // "instagram_manage_insights",
                        // "ads_read",
                    ].join(","),
                },
            },
            allowDangerousEmailAccountLinking: true,
        }),
    ],
    secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "vikdash-super-secret-development-key-123456789",
    trustHost: true,
    callbacks: {
        async signIn({ user, account, profile }: any) {
            try {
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

                    // Log individual session details
                    await supabase.from('vikdash_sessions').insert({
                        user_email: email,
                        provider: account?.provider,
                        session_started: new Date().toISOString()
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

                    // Log their very first session
                    await supabase.from('vikdash_sessions').insert({
                        user_email: email,
                        provider: account?.provider,
                        session_started: new Date().toISOString()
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
        async jwt({ token, account, profile }: any) {
            // DUAL-PROVIDER SUPPORT: Store tokens PER provider
            // so Google + Meta can coexist without disconnecting each other
            if (account) {
                if (account.provider === 'google') {
                    token.googleAccessToken = account.access_token;
                    token.googleRefreshToken = account.refresh_token;
                    token.googleExpiresAt = account.expires_at;
                } else if (account.provider === 'facebook') {
                    token.metaAccessToken = account.access_token;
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
                    }
                } catch (e) {
                    console.log('Provider token restore skipped:', e);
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
                // Quick check: which providers are connected
                providers: {
                    google: !!token.googleAccessToken,
                    meta: !!token.metaAccessToken,
                },
            };
        },
    },
    session: {
        strategy: "jwt" as "jwt",
    },
};

export const { handlers: { GET, POST }, auth } = NextAuth(authOptions);
