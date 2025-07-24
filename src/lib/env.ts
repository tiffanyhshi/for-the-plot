function getRequiredEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

export const env = {
  DATABASE_URL: getRequiredEnv('DATABASE_URL'),
  NEXTAUTH_SECRET: getRequiredEnv('NEXTAUTH_SECRET'),
  NEXTAUTH_URL: process.env.NEXTAUTH_URL || 'http://localhost:3000',
  GOOGLE_CLIENT_ID: getRequiredEnv('GOOGLE_CLIENT_ID'),
  GOOGLE_CLIENT_SECRET: getRequiredEnv('GOOGLE_CLIENT_SECRET'),
} 