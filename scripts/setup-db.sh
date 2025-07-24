#!/bin/bash

echo "🚀 Setting up database..."

# Generate Prisma client
echo "📦 Generating Prisma client..."
pnpm prisma generate

# Push schema to database
echo "📊 Pushing schema to database..."
pnpm prisma db push

echo "✅ Database setup complete!"
echo "💡 Don't forget to set up your environment variables:"
echo "   - DATABASE_URL"
echo "   - NEXTAUTH_SECRET"
echo "   - GOOGLE_CLIENT_ID"
echo "   - GOOGLE_CLIENT_SECRET" 