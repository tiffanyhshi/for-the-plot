# Deployment Guide - Render

This guide will help you deploy your alignment chart social app to Render.

## Prerequisites

1. **Neon Database**: Set up a PostgreSQL database on [Neon](https://neon.tech/)
2. **Google OAuth**: Configure OAuth app in [Google Cloud Console](https://console.cloud.google.com/)
3. **Render Account**: Sign up at [Render](https://render.com/)

## Step 1: Database Setup (Neon)

1. Create a new database on Neon
2. Copy the connection string (it should look like: `postgresql://username:password@host/dbname`)
3. Save this for your environment variables

## Step 2: Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add your Render domain to authorized domains:
   - For production: `https://your-app-name.onrender.com`
   - Add callback URL: `https://your-app-name.onrender.com/api/auth/callback/google`

## Step 3: Deploy to Render

### Create Web Service

1. Go to [Render Dashboard](https://dashboard.render.com/)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure:
   - **Name**: `your-app-name`
   - **Environment**: `Node`
   - **Build Command**: `pnpm install && pnpm build`
   - **Start Command**: `pnpm start`
   - **Node Version**: `18` or `20`

### Environment Variables

Add these environment variables in Render:

```env
DATABASE_URL=your_neon_connection_string
NEXTAUTH_SECRET=d/E+TWuovzGKWwXwLU2hmN2eWTGm1HyLsckHa1uqrQo=
NEXTAUTH_URL=https://your-app-name.onrender.com
GOOGLE_CLIENT_ID=1001187290146-vqj1rll9250g11kqbeab0btl8a000te9.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
NODE_ENV=production
```

**Important**: Replace `your-app-name` with your actual Render app name!

### Database Migration

After deployment, you'll need to push your schema to the database:

1. Go to your Render service dashboard
2. Open the "Shell" tab
3. Run: `pnpm db:push`

## Step 4: Verify Deployment

1. Visit your app at `https://your-app-name.onrender.com`
2. Test Google OAuth login
3. Test API endpoints:
   - Try submitting an alignment
   - Check if streaks work
   - Verify notifications

## Troubleshooting

### Common Issues

**1. Prisma Client Not Generated**

- Ensure `postinstall` script runs: `prisma generate`
- Check build logs for Prisma generation

**2. Database Connection Errors**

- Verify DATABASE_URL is correct
- Ensure Neon database is accessible
- Run `pnpm db:push` after first deployment

**3. OAuth Errors**

- Check NEXTAUTH_URL matches your Render domain
- Verify Google OAuth redirect URLs
- Ensure NEXTAUTH_SECRET is set

**4. Build Failures**

- Check Node.js version compatibility
- Verify all dependencies are in package.json
- Look for TypeScript errors in build logs

### Logs and Debugging

- Check Render logs in the dashboard
- Use `console.log` statements for debugging
- Monitor database connections in Neon dashboard

## Production Considerations

1. **Environment Variables**: Never commit secrets to git
2. **Database Backups**: Set up automated backups in Neon
3. **Monitoring**: Use Render's built-in monitoring
4. **SSL**: Render provides SSL certificates automatically
5. **Custom Domain**: Configure custom domain in Render if needed

## Scaling

- Render automatically handles scaling
- Monitor resource usage in dashboard
- Consider upgrading plan if needed

Your alignment chart social app should now be live! 🚀
