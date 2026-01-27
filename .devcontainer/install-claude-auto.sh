#!/bin/bash

# Install claude-auto from GitHub releases (pre-built binary)
# Run this script from inside the dev container

set -e

echo "🚀 Installing claude-auto from GitHub..."
echo ""

# Detect architecture
ARCH=$(uname -m)
case $ARCH in
    x86_64)
        ARCH="amd64"
        ;;
    aarch64|arm64)
        ARCH="arm64"
        ;;
    *)
        echo "❌ Unsupported architecture: $ARCH"
        exit 1
        ;;
esac

PLATFORM="linux"
BINARY_NAME="claude-auto-${PLATFORM}-${ARCH}"
ARCHIVE_NAME="${BINARY_NAME}.tar.gz"

echo "Detected platform: ${PLATFORM}-${ARCH}"
echo ""

# Get latest release tag or use specified version
VERSION="${CLAUDE_AUTO_VERSION:-latest}"
if [ "$VERSION" = "latest" ]; then
    echo "🔍 Finding latest release..."
    VERSION=$(curl -fsSL "https://api.github.com/repos/darrillaga/claude-auto/releases/latest" | grep '"tag_name"' | sed -E 's/.*"([^"]+)".*/\1/')

    if [ -z "$VERSION" ]; then
        echo "❌ Could not determine latest release"
        exit 1
    fi
fi

echo "Version: ${VERSION}"
echo ""

# Download URL
DOWNLOAD_URL="https://github.com/darrillaga/claude-auto/releases/download/${VERSION}/${ARCHIVE_NAME}"

echo "📦 Downloading from GitHub releases..."
TEMP_DIR=$(mktemp -d)
cd "$TEMP_DIR"

if ! curl -fsSL "$DOWNLOAD_URL" -o "$ARCHIVE_NAME"; then
    echo "❌ Download failed from: $DOWNLOAD_URL"
    echo ""
    echo "The release might still be building. Please wait a few minutes and try again."
    echo "Or check: https://github.com/darrillaga/claude-auto/releases"
    rm -rf "$TEMP_DIR"
    exit 1
fi

echo "✅ Downloaded successfully"
echo ""

# Extract archive
echo "📂 Extracting..."
tar -xzf "$ARCHIVE_NAME"

if [ ! -f "$BINARY_NAME" ]; then
    echo "❌ Binary not found after extraction"
    rm -rf "$TEMP_DIR"
    exit 1
fi

chmod +x "$BINARY_NAME"

# Install to user directory (no sudo needed)
echo "📦 Installing claude-auto to ~/.local/bin..."
mkdir -p "$HOME/.local/bin"
cp "$BINARY_NAME" "$HOME/.local/bin/claude-auto"
chmod +x "$HOME/.local/bin/claude-auto"
echo "✅ Binary installed!"

# Clean up
cd - > /dev/null
rm -rf "$TEMP_DIR"

# Update PATH if needed
if [[ ":$PATH:" != *":$HOME/.local/bin:"* ]]; then
    echo "📝 Adding ~/.local/bin to PATH..."
    if [ -f "$HOME/.bashrc" ]; then
        echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.bashrc"
    fi
    if [ -f "$HOME/.zshrc" ]; then
        echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.zshrc"
    fi
    export PATH="$HOME/.local/bin:$PATH"
    echo "✅ PATH updated"
fi

# Create default config
if [ ! -f "$HOME/.claude-auto.conf" ]; then
    echo "⚙️  Creating default config at ~/.claude-auto.conf..."
    cat > "$HOME/.claude-auto.conf" << 'EOF'
# Default claude-auto configuration for dev container
# Rate limit auto-resume is enabled by default

# Skip permissions in dev container sandbox
claude-flags=--dangerously-skip-permissions

# Wrapper settings
verbose=false
default-wait=10m
cooldown=30s

# Logging (uncomment to enable)
#log=/tmp/claude-auto.log
EOF
    echo "✅ Config created!"
else
    echo "ℹ️  Config already exists at ~/.claude-auto.conf"
fi

# Verify installation
echo ""
echo "✅ Installation complete!"
echo ""
echo "Verifying installation..."
if command -v claude-auto &> /dev/null; then
    echo "✅ claude-auto is in PATH"
    echo ""
    claude-auto --version
    echo ""
else
    echo "⚠️  claude-auto not in current PATH"
    echo ""
    echo "To use it in this session:"
    echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
    echo ""
    echo "Or restart your terminal, then run:"
    echo "  claude-auto --version"
fi

echo ""
echo "🎉 Ready to use!"
echo ""
echo "Usage:"
echo "  claude-auto              # Interactive mode with auto-resume"
echo "  claude-auto -p \"task\"    # One-shot mode"
echo "  claude-auto --verbose    # With verbose logging"
echo ""
echo "Location: ~/.local/bin/claude-auto"
echo "Config: ~/.claude-auto.conf"
echo "Source: https://github.com/darrillaga/claude-auto"
echo ""
