FROM node:20-bookworm

# Install additional tools
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends \
    postgresql-client \
    git \
    curl \
    wget \
    vim \
    zsh \
    && apt-get clean -y && rm -rf /var/lib/apt/lists/*

# Install Go for building claude-auto
RUN curl -fsSL https://go.dev/dl/go1.21.6.linux-amd64.tar.gz -o /tmp/go.tar.gz \
    && tar -C /usr/local -xzf /tmp/go.tar.gz \
    && rm /tmp/go.tar.gz
ENV PATH="/usr/local/go/bin:${PATH}"

# Install global npm packages
RUN npm install -g npm@latest @anthropic-ai/claude-code

# Clone and build claude-auto from GitHub
ARG CLAUDE_AUTO_VERSION=v1.0.0
RUN git clone --depth 1 --branch ${CLAUDE_AUTO_VERSION} https://github.com/darrillaga/claude-auto.git /tmp/claude-auto \
    && cd /tmp/claude-auto \
    && go build -o /usr/local/bin/claude-auto \
    && chmod +x /usr/local/bin/claude-auto \
    && rm -rf /tmp/claude-auto

# Set up workspace
WORKDIR /workspace

# Configure git to trust the workspace directory
RUN git config --global --add safe.directory /workspace

# Set user
USER node

# Copy default claude-auto config to node user's home
COPY --chown=node:node .devcontainer/.claude-auto.conf /home/node/.claude-auto.conf
