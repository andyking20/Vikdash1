import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";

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
