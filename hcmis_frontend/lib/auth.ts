import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { JWT } from "@auth/core/jwt";

declare module "@auth/core/types" {
  interface User {
    accessToken?: string;
    refreshToken?: string;
    role?: string;
    profilePicture?: string;
  }
  interface Session {
    accessToken?: string;
    refreshToken?: string;
    user: {
      name?: string;
      email?: string;
      role?: string;
      profilePicture?: string;
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    role?: string;
    profilePicture?: string;
  }
}

export const { auth, handlers } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null;
        }

        try {
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/token/`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                username: credentials.username,
                password: credentials.password,
              }),
            },
          );

          const data = await res.json();

          if (res.ok && data.access) {
            // Fetch user details
            const userRes = await fetch(
              `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/me/`,
              {
                headers: {
                  Authorization: `Bearer ${data.access}`,
                },
              },
            );
            const user = await userRes.json();

            return {
              id: user.id,
              email: user.email,
              name: user.get_user_fullname
                ? user.get_user_fullname
                : `${user.first_name} ${user.last_name}`,
              accessToken: data.access,
              refreshToken: data.refresh,
              role: user.user_role,
              profilePicture: user.profile_picture,
            };
          }
        } catch (_error) {
          // Authentication failed
        }

        return null;
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.role = user.role as string | undefined;
        token.profilePicture = user.profilePicture as string | undefined;
      }

      // Check if access token is expired and refresh if needed
      if (token.accessToken) {
        try {
          const payload = JSON.parse(atob(token.accessToken.split(".")[1]));
          const currentTime = Math.floor(Date.now() / 1000);
          if (payload.exp < currentTime + 60) {
            // Refresh if expires in less than 1 minute
            const res = await fetch(
              `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/token/refresh/`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  refresh: token.refreshToken,
                }),
              },
            );
            const data = await res.json();
            if (res.ok && data.access) {
              token.accessToken = data.access;
              if (data.refresh) {
                token.refreshToken = data.refresh;
              }
            }
          }
         } catch (error) {
         }
      }

      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      session.refreshToken = token.refreshToken;
      session.user.role = token.role as string | undefined;
      session.user.profilePicture = token.profilePicture as string | undefined;
      return session;
    },
  },
  events: {
    async signOut(message: any) {
      // Blacklist the refresh token on the backend
      if (message.token?.refreshToken) {
        try {
          await fetch(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/token/blacklist/`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                refresh: message.token.refreshToken,
              }),
            },
          );
         } catch (error) {
         }
      }
    },
  },
  pages: {
    signIn: "/login",
  },
});
