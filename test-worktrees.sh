#!/bin/bash

# Script to test individual worktrees
# Usage: ./test-worktrees.sh [worktree-name]
# Example: ./test-worktrees.sh EqWhU

WORKTREE_BASE="/Users/christophersilva/.cursor/worktrees/Gent"

if [ -z "$1" ]; then
  echo "Available worktrees:"
  echo "  1. EqWhU - /Users/christophersilva/.cursor/worktrees/Gent/EqWhU"
  echo "  2. ZUySW - /Users/christophersilva/.cursor/worktrees/Gent/ZUySW"
  echo "  3. xUA9k - /Users/christophersilva/.cursor/worktrees/Gent/xUA9k"
  echo ""
  echo "Usage: ./test-worktrees.sh [EqWhU|ZUySW|xUA9k]"
  exit 1
fi

WORKTREE_NAME=$1
WORKTREE_PATH="$WORKTREE_BASE/$WORKTREE_NAME"

if [ ! -d "$WORKTREE_PATH" ]; then
  echo "Error: Worktree not found at $WORKTREE_PATH"
  exit 1
fi

echo "🚀 Starting Gent dev server from worktree: $WORKTREE_NAME"
echo "📁 Path: $WORKTREE_PATH"
echo ""

cd "$WORKTREE_PATH"

# Check if node_modules exists, if not install dependencies
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

# Build main process if needed
if [ ! -d "dist" ] || [ ! -f "dist/main.js" ]; then
  echo "🔨 Building main process..."
  npm run build:main
fi

# Check if port 5173 is in use and kill it
if lsof -ti:5173 > /dev/null 2>&1; then
  echo "⚠️  Port 5173 is in use. Stopping existing process..."
  lsof -ti:5173 | xargs kill -9 2>/dev/null
  sleep 1
fi

echo ""
echo "✅ Starting dev server..."
echo "Press Ctrl+C to stop"
echo ""

npm run dev

