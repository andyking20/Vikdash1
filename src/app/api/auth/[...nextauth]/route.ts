import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import { supabase } from "@/lib/supabase";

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
                        "public_profile",
                        // Uncomment these after Meta App Review approval:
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
                    .select('id, login_count')
                    .eq('email', email)
                    .single();

                if (existingUser) {
                    // UPDATE existing user's login activity
                    await supabase
                        .from('vikdash_users')
                        .update({
                            last_login: new Date().toISOString(),
                            login_count: (existingUser.login_count || 0) + 1,
                            provider: account?.provider, // update last used provider
                            avatar_url: avatar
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
                    await supabase.from('vikdash_users').insert({
                        email: email,
                        name: name,
                        avatar_url: avatar,
                        provider: account?.provider,
                        login_count: 1,
                        last_login: new Date().toISOString()
                    });

                    // Log their very first session
                    await supabase.from('vikdash_sessions').insert({
                        user_email: email,
                        provider: account?.provider,
                        session_started: new Date().toISOString()
                    });
                }
            } catch (err) {
                console.error("Failed to save login activity to Supabase:", err);
                // We catch the error so if Supabase is offline, the user can STILL log in.
            }

            return true; // Allow the sign-in to complete
        },
        async jwt({ token, account, profile }: any) {
            // On first sign-in, persist the OAuth tokens
            // This happens automatically for EVERY user who connects
            if (account) {
                token.accessToken = account.access_token;
                token.refreshToken = account.refresh_token;
                token.provider = account.provider;
                token.expiresAt = account.expires_at;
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
            // Expose everything needed to the frontend/API routes
            // No double auth needed — user's OAuth token is all we need
            return {
                ...session,
                accessToken: token.accessToken,
                refreshToken: token.refreshToken,
                provider: token.provider,
                profileData: token.profileData,
            };
        },
    },
    session: {
        strategy: "jwt" as "jwt",
    },
};

export const { handlers: { GET, POST }, auth } = NextAuth(authOptions);
