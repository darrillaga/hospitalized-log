# Install claude-auto Without Rebuilding Container

If your dev container is already running and you don't want to rebuild, use this quick install method.

## Quick Install (Inside Running Container)

**1. Open terminal in VS Code (inside the container)**

**2. Run the install script:**

```bash
bash .devcontainer/install-claude-auto.sh
```

That's it! The script will:

- ✅ Download pre-built binary from GitHub releases
- ✅ Install to ~/.local/bin (no sudo needed)
- ✅ Add to PATH automatically
- ✅ Create default config (~/.claude-auto.conf)

## Verify Installation

```bash
# Restart terminal or reload PATH
source ~/.bashrc

# Check it's installed
claude-auto 2>&1 | head -5

# View config
cat ~/.claude-auto.conf
```

## Start Using

```bash
# Interactive mode with auto-resume
claude-auto

# One-shot mode
claude-auto -p "implement authentication"

# With verbose logging
claude-auto --verbose
```

## What Gets Installed

**Binary:**

- Location: `~/.local/bin/claude-auto`
- Version: Latest from GitHub releases
- Platform: Linux (automatically detected: amd64 or arm64)

**Config:**

- Location: `~/.claude-auto.conf`
- Pre-configured with `--dangerously-skip-permissions` for dev containers
- Auto-resume enabled by default

## Troubleshooting

**"Download failed"**

- GitHub release might still be building (check https://github.com/darrillaga/claude-auto/releases)
- Check internet connection in container
- Try specifying version: `CLAUDE_AUTO_VERSION=v1.0.0 bash .devcontainer/install-claude-auto.sh`

**"claude-auto not found"**

- Restart your terminal: `exec bash` or `exec zsh`
- Or manually add to PATH: `export PATH="$HOME/.local/bin:$PATH"`

**"Permission denied"**

- Script installs to user directory, no sudo needed
- If issues persist, manually download:
  ```bash
  curl -fsSL https://github.com/darrillaga/claude-auto/releases/latest/download/claude-auto-linux-amd64.tar.gz | tar -xz
  mkdir -p ~/.local/bin
  mv claude-auto-linux-amd64 ~/.local/bin/claude-auto
  chmod +x ~/.local/bin/claude-auto
  ```

## Next Time: Use Rebuild

For future dev containers, simply rebuild to have claude-auto pre-installed:

1. Press `F1` in VS Code
2. Select **"Dev Containers: Rebuild Container"**
3. claude-auto will be installed automatically from GitHub

The Dockerfile now pulls from GitHub, so anyone can rebuild the container without needing local source!

## Source

- GitHub: https://github.com/darrillaga/claude-auto
- Releases: https://github.com/darrillaga/claude-auto/releases
- Documentation: See README.md in repository
