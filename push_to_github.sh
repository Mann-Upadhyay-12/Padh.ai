#!/bin/bash

# Configuration
REMOTE_URL="https://github.com/Mann-Upadhyay-12/Padh.ai"
BRANCH_NAME="main"

# Initialize Git if not already done
if [ ! -d .git ]; then
    echo "Initializing git..."
    git init
fi

# Rename branch to main if it's master or doesn't exist
current_branch=$(git branch --show-current)
if [ "$current_branch" != "$BRANCH_NAME" ]; then
    echo "Renaming branch to $BRANCH_NAME..."
    git branch -M "$BRANCH_NAME"
fi

# Add the remote if it doesn't exist, otherwise update it
if git remote | grep -q "origin"; then
    echo "Updating existing origin remote..."
    git remote set-url origin "$REMOTE_URL"
else
    echo "Adding origin remote..."
    git remote add origin "$REMOTE_URL"
fi

# Add all files
echo "Adding files..."
git add .

# Check if there are changes to commit
if git diff-index --quiet HEAD --; then
    echo "No changes to commit."
else
    echo "Committing changes..."
    git commit -m "Initial commit: Padh.ai project structure and source code"
fi

# Push to GitHub
echo "Pushing to GitHub..."
git push -u origin "$BRANCH_NAME"

echo "Done!"
