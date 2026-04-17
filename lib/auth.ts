import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { compare } from "bcryptjs"

interface User {
  id: string
  name: string
  email: string
  password: string
  role: string
}

function getUsers(): User[] {
  const users: User[] = []
  
  const adminEmail = process.env.ADMIN_EMAIL || 'aaradhyabodade@gmail.com'
  const adminPassword = process.env.ADMIN_PASSWORD || '$2a$12$KBA7gFj26VG4K/TgxhI5MuAsN4DgkhdMOMPzcXueCoibH8ZnN4zaG'
  const adminName = process.env.ADMIN_NAME || 'Admin User'
  
  users.push({
    id: "1",
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: "admin",
  })

  if (process.env.USER_EMAIL && process.env.USER_PASSWORD) {
    users.push({
      id: "2",
      name: process.env.USER_NAME || 'User',
      email: process.env.USER_EMAIL,
      password: process.env.USER_PASSWORD,
      role: "user",
    })
  }
  
  return users
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name: string
      email: string
      role: string
    }
  }
  interface User {
    role: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: string
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const users = getUsers()
        const user = users.find((u) => u.email === credentials.email)
        if (!user) return null

        const isValid = await compare(credentials.password, user.password)
        if (!isValid) return null

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = token.id
      session.user.role = token.role
      return session
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
  session: {
    strategy: "jwt",
  },
}
