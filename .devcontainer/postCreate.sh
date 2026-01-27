#!/bin/bash

set -e

echo "🚀 Running post-create setup..."

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
until pg_isready -h localhost -p 5432 -U postgres; do
  echo "  PostgreSQL is unavailable - sleeping"
  sleep 2
done
echo "✅ PostgreSQL is ready!"

# Install npm dependencies if package.json exists
if [ -f "package.json" ]; then
  echo "📦 Installing npm dependencies..."
  npm install
  echo "✅ Dependencies installed!"
else
  echo "⚠️  No package.json found yet. Run npm install after project initialization."
fi

# Setup .env.local if it doesn't exist
if [ ! -f ".env.local" ]; then
  if [ -f ".env.example" ]; then
    echo "📝 Creating .env.local from .env.example..."
    cp .env.example .env.local
    # Set default DATABASE_URL for dev container
    echo "" >> .env.local
    echo "# Dev Container PostgreSQL" >> .env.local
    echo "DATABASE_URL=\"postgresql://postgres:postgres@localhost:5432/hospital_care\"" >> .env.local
    echo "✅ .env.local created!"
  else
    echo "📝 Creating default .env.local..."
    cat > .env.local << EOF
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hospital_care"

# NextAuth (update these after setup)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="dev-secret-change-in-production"

# Google OAuth (add your credentials)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# OpenAI (optional - for premium features)
OPENAI_API_KEY=""

# WhatsApp (optional - for WhatsApp integration)
WHATSAPP_ACCESS_TOKEN=""
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_VERIFY_TOKEN=""
EOF
    echo "✅ Default .env.local created!"
  fi
fi

# Run Prisma migrations if prisma folder exists
if [ -d "prisma" ]; then
  echo "🗄️  Running Prisma migrations..."
  npx prisma generate || echo "⚠️  Prisma generate failed (expected if schema not created yet)"
  npx prisma migrate dev --name init || echo "⚠️  Prisma migrate failed (expected if schema not created yet)"
  echo "✅ Prisma setup complete!"
fi

# Configure git
echo "🔧 Configuring git..."
git config --global --add safe.directory /workspace
echo "✅ Git configured!"

echo ""
echo "✅ Setup complete! You can now:"
echo "   - Run 'npm run dev' to start the development server"
echo "   - Run 'npm run lint' to check code quality"
echo "   - Run 'npm test' to run tests"
echo ""
echo "🤖 Claude Code with Auto-Resume is installed!"
echo "   - First time: Run 'claude auth login' to authenticate"
echo "   - Start Claude: Run 'claude-auto' for interactive mode with auto-resume"
echo "   - One-shot: Run 'claude-auto -p \"your task\"'"
echo "   - Config: Edit ~/.claude-auto.conf to customize settings"
echo ""
echo "✨ Auto-resume features:"
echo "   - Rate limits automatically detected and handled"
echo "   - Waits intelligently and sends 'continue' automatically"
echo "   - Permissions already configured (--dangerously-skip-permissions)"
echo ""
