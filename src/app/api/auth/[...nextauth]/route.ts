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
                    // We request these specific scopes to get access to YouTube and Google Ads later
                    scope: "openid email profile https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/adwords",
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
                    // Start with basic scopes. Advanced scopes (ads_read, instagram_basic)
                    // MUST be approved in the Meta Dev dashboard "App Review" first!
                    scope: "email",
                },
            },
            allowDangerousEmailAccountLinking: true,
        }),
    ],
    secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "vikdash-super-secret-development-key-123456789",
    trustHost: true,
    callbacks: {
        async jwt({ token, account, profile }: any) {
            // Persist the OAuth access_token to the token right after signin
            if (account) {
                token.accessToken = account.access_token;
                token.provider = account.provider;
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
            // Send properties to the client, like an access_token from a provider.
            return {
                ...session,
                accessToken: token.accessToken,
                provider: token.provider,
                profileData: token.profileData,
            };
        },
    },
    // We use JWT strategy for session management
    session: {
        strategy: "jwt" as "jwt",
    },
};

export const { handlers: { GET, POST }, auth } = NextAuth(authOptions);
