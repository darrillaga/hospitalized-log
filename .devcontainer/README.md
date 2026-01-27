# Development Container

This project includes a complete development container configuration for a consistent development environment across all contributors.

## What's Included

- **Node.js 20** - Latest LTS version
- **PostgreSQL 16** - Database server
- **Claude Code with Auto-Resume** - AI-powered development assistant with automatic rate limit handling
- **claude-auto v1.0.0** - Pulled from [GitHub](https://github.com/darrillaga/claude-auto) and built automatically
- **Go 1.21** - For building tools
- **GitHub CLI** - For repository management
- **Git** - With Oh My Zsh
- **VS Code Extensions** - Pre-configured extensions for optimal development

### Pre-installed VS Code Extensions

- ESLint - Code linting
- Prettier - Code formatting
- Tailwind CSS IntelliSense - Tailwind support
- Prisma - Database schema support
- Docker - Container management
- GitHub Copilot - AI pair programming (if you have access)
- Error Lens - Inline error display
- Code Spell Checker - Spell checking

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop) installed and running
- [Visual Studio Code](https://code.visualstudio.com/) installed
- [Dev Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) installed in VS Code

## Getting Started

### Option 1: Using VS Code

1. Open this project in VS Code
2. When prompted, click **"Reopen in Container"**
   - Or press `F1` and select **"Dev Containers: Reopen in Container"**
3. Wait for the container to build (first time takes ~5 minutes)
4. The container will automatically:
   - Install npm dependencies
   - Set up PostgreSQL
   - Create `.env.local` with database connection
   - Run Prisma migrations (if available)

### Option 2: Using Command Line

```bash
# In VS Code, press F1 and run:
Dev Containers: Rebuild and Reopen in Container
```

## What Happens on Container Start

The `postCreate.sh` script automatically runs and:

1. ✅ Waits for PostgreSQL to be ready
2. ✅ Installs npm dependencies (if `package.json` exists)
3. ✅ Creates `.env.local` with default values
4. ✅ Runs Prisma migrations (if `prisma/` exists)
5. ✅ Configures git

## Using Claude Code with Auto-Resume

Claude Code is pre-installed with `claude-auto`, a wrapper that automatically handles rate limits by detecting them and sending "continue" after waiting.

### First Time Setup

1. **Authenticate Claude Code**:

   ```bash
   claude auth login
   ```

   This will open a browser to authenticate with your Anthropic account.

2. **Verify installation**:
   ```bash
   claude --version
   claude-auto 2>&1 | head -5
   ```

### Resume Development

**Recommended: Use claude-auto for automatic rate limit handling**

```bash
# Interactive mode with auto-resume (recommended)
claude-auto

# One-shot mode
claude-auto -p "implement user authentication"

# With verbose logging
claude-auto --verbose
```

**Alternative: Direct Claude CLI (manual rate limit handling)**

```bash
# Start Claude Code in chat mode
claude chat

# Or use the project mode
claude --project
```

### Auto-Resume Features

The `claude-auto` wrapper provides:

- ✅ **Automatic rate limit detection** - 7 patterns recognized
- ✅ **Smart waiting** - Parses wait times from messages
- ✅ **Auto-continue** - Sends "continue" after wait + jitter
- ✅ **Exponential backoff** - Increases wait if needed
- ✅ **Pre-configured** - Permissions already set for dev container

**Configuration**: Edit `~/.claude-auto.conf` to customize:

```bash
# View current config
cat ~/.claude-auto.conf

# Edit config
vim ~/.claude-auto.conf
```

**Source & Updates**:

- Open source: https://github.com/darrillaga/claude-auto
- License: MIT
- Built automatically from GitHub during container build
- To update: Rebuild container with newer version tag in Dockerfile

**Install in Running Container**:
If you don't want to rebuild, install manually:

```bash
bash .devcontainer/install-claude-auto.sh
```

See [INSTALL_CLAUDE_AUTO.md](.devcontainer/INSTALL_CLAUDE_AUTO.md) for details.

### Working with Claude

Inside the container, Claude has access to:

- All project files
- Git repository
- npm scripts
- Database (PostgreSQL)
- All development tools

You can ask Claude to:

- Continue with Phase 1 (Next.js initialization)
- Run tests and validation
- Create new features
- Fix bugs
- Review code quality

**Example**: To resume where we left off:

```bash
# Recommended with auto-resume
claude-auto

# Then tell Claude:
# "Continue with Phase 1: Project Initialization.
#  Initialize Next.js 14 with TypeScript, set up ESLint and Prettier."

# Or use one-shot mode
claude-auto -p "Continue with Phase 1: Initialize Next.js 14 with TypeScript"
```

### Claude Skills

This project includes custom Claude skills in `.claude/commands/`:

- `/preview` - Start dev server
- `/validate` - Run all checks before push
- `/quality` - Code quality audit

You can use these inside Claude chat sessions.

### Persistence

Your Claude authentication is stored in the container and will persist across container restarts. If you rebuild the container, you'll need to authenticate again.

---

## Environment Variables

The dev container automatically creates `.env.local` with:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hospital_care"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="dev-secret-change-in-production"
```

You'll need to add:

- Google OAuth credentials
- OpenAI API key (for premium features)
- WhatsApp credentials (for WhatsApp integration)

## Ports

The following ports are forwarded:

- **3000** - Next.js development server
- **5432** - PostgreSQL database

## Database Access

### From within the container

```bash
# Connect to PostgreSQL
psql -h localhost -U postgres -d hospital_care

# Or use Prisma Studio
npx prisma studio
```

### From your host machine

Connect to `localhost:5432` with:

- **Username**: postgres
- **Password**: postgres
- **Database**: hospital_care

## Troubleshooting

### Container fails to start

1. Make sure Docker Desktop is running
2. Try rebuilding the container:
   - Press `F1` → **"Dev Containers: Rebuild Container"**

### PostgreSQL connection errors

The postCreate script waits for PostgreSQL to be ready, but if you still have issues:

```bash
# Check if PostgreSQL is running
pg_isready -h localhost -p 5432 -U postgres

# Restart the container
# Press F1 → "Dev Containers: Rebuild Container"
```

### npm install fails

```bash
# Clear npm cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Prisma errors

```bash
# Regenerate Prisma client
npx prisma generate

# Reset database (⚠️ deletes all data)
npx prisma migrate reset
```

## Working with the Container

### Running the dev server

```bash
npm run dev
```

Visit http://localhost:3000

### Running tests

```bash
npm test
npm run test:coverage
```

### Linting and formatting

```bash
npm run lint
npm run format
```

### Database operations

```bash
# Generate Prisma client
npx prisma generate

# Create migration
npx prisma migrate dev --name migration_name

# Open Prisma Studio
npx prisma studio

# Reset database
npx prisma migrate reset
```

## Customizing the Container

### Adding VS Code extensions

Edit `.devcontainer/devcontainer.json`:

```json
{
  "customizations": {
    "vscode": {
      "extensions": ["your.extension-id"]
    }
  }
}
```

### Installing additional tools

Edit `.devcontainer/Dockerfile`:

```dockerfile
RUN apt-get update && apt-get install -y your-package
```

### Adding environment variables

Edit `.devcontainer/docker-compose.yml`:

```yaml
services:
  app:
    environment:
      - YOUR_VAR=value
```

## Data Persistence

PostgreSQL data is stored in a Docker volume `postgres-data`, so your database persists even if you rebuild the container.

To completely reset:

```bash
# Remove the volume
docker volume rm hospitalaized-log_postgres-data

# Rebuild container
# Press F1 → "Dev Containers: Rebuild Container"
```

## Performance Tips

### For macOS/Windows users

Docker on Mac/Windows can be slower than Linux. To improve performance:

1. Allocate more resources to Docker Desktop:
   - **Settings** → **Resources**
   - Increase CPU and Memory

2. Use the built-in terminal in VS Code (runs inside the container)

3. Avoid running npm commands from your host machine

## Stopping the Container

When you close VS Code, the container keeps running. To stop it:

```bash
docker-compose -f .devcontainer/docker-compose.yml down
```

Or use Docker Desktop to stop the containers.

## Getting Help

If you encounter issues:

1. Check this README
2. Check the project's main [README](../README.md)
3. Open an issue on GitHub
4. Ask in the project discussions

## Resources

- [VS Code Dev Containers Documentation](https://code.visualstudio.com/docs/devcontainers/containers)
- [Docker Documentation](https://docs.docker.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
