# Publishing Guide

## Automated Publishing via GitHub Releases (Recommended)

This package uses GitHub Actions to automatically publish to npm when a GitHub Release is published.

### Prerequisites for Maintainers

1. **npm account** with publish rights to the `cursor-background-agent-mcp-server` package
2. **NPM_TOKEN repository secret** configured in GitHub:
   - Go to [GitHub repository settings](https://github.com/samuelbalogh/cursor-background-agent-mcp/settings/secrets/actions)
   - Add a new repository secret named `NPM_TOKEN`
   - Value should be an npm access token with publish permissions
   - Create npm token at: https://www.npmjs.com/settings/tokens

### Publishing Process

1. **Update the version** in `package.json` following semantic versioning
2. **Create a GitHub Release**:
   - Go to [GitHub Releases](https://github.com/samuelbalogh/cursor-background-agent-mcp/releases)
   - Click "Create a new release"
   - Create a new tag that matches the version in `package.json` (e.g., `v1.0.0`)
   - Add release notes describing the changes
   - Click "Publish release"
3. **Automated workflow** will trigger and:
   - Build the package using `npm ci`
   - Run tests and build via `prepublishOnly` script
   - Publish to npm with provenance metadata
   - Package will be available at: https://www.npmjs.com/package/cursor-background-agent-mcp-server

### GitHub Actions Workflow

The automated publish workflow is located at:
```
.github/workflows/publish-npm.yml
```

```yaml
name: Publish Package to npm
on:
  release:
    types: [published]
permissions:
  contents: read
  id-token: write
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '20.x'
          registry-url: 'https://registry.npmjs.org'
          cache: 'npm'
      - run: npm ci
      - run: npm publish --provenance
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### Reference

Based on the official GitHub documentation: [Publishing Node.js packages](https://docs.github.com/en/actions/tutorials/publish-packages/publish-nodejs-packages)

## Local Testing (Development Use)

For local development and testing before publishing:

### Step 1: Build the project
```bash
git clone https://github.com/samuelbalogh/cursor-background-agent-mcp.git
cd cursor-background-agent-mcp
npm install
npm run build
```

### Step 2: Test locally with MCP clients

Replace the path in your `mcp_settings.json`:

```json
{
  "cursor-background-agents": {
    "command": "npx",
    "args": [
      "-y",
      "cursor-background-agent-mcp-server"
    ],
    "env": {
      "CURSOR_API_KEY": "your-actual-cursor-api-key"
    },
    "disabled": false,
    "autoApprove": [
      "launchAgent",
      "listAgents",
      "listModels"
    ],
    "alwaysAllow": [
      "getAgentStatus",
      "getAgentConversation",
      "listAgents",
      "listModels",
      "listRepositories"
    ]
  }
}
```

**📝 Now uses `npx -y` for easy setup!**
No need to build or specify a full path—just ensure you have [Node.js](https://nodejs.org/) and npm installed.

## Manual Publishing (Fallback)

If automated publishing fails, you can publish manually:

### Prerequisites
- npm account with publish rights
- npm CLI logged in (`npm login`)

### Steps
```bash
# Test the package locally
npm run build
npm test

# Dry run first
npm publish --dry-run

# If everything looks good, publish
npm publish --provenance
```

## After Publishing

Once published to npm, users can install and use the package with:

```json
{
  "cursor-background-agents": {
    "command": "npx",
    "args": [
      "-y",
      "cursor-background-agent-mcp-server"
    ],
    "env": {
      "CURSOR_API_KEY": "their-cursor-api-key"
    },
    "disabled": false,
    "autoApprove": [
      "launchAgent",
      "listAgents",
      "listModels"
    ]
  }
}
```

## Troubleshooting

### "Connection closed" error
- Make sure the path is correct in your `mcp_settings.json`
- Ensure `CURSOR_API_KEY` is set in the environment variables
- Check VS Code/Kilo Code extension logs for detailed errors

### Permission errors
- Make sure the script is executable: `chmod +x dist/mcpStdioServer.js`
- Check file permissions on the directory

### API key issues  
- Verify your Cursor API key is valid
- Get it from: https://cursor.com/dashboard?tab=integrations

### GitHub Actions publishing failures
- Check that `NPM_TOKEN` secret is properly configured
- Verify the npm token has publish permissions
- Ensure the package version in `package.json` matches the release tag
- Check the Actions logs for detailed error messages

### Testing manually
You can test the server works by running:
```bash
node test-mcp.js
```
This will show you if the MCP protocol is working correctly.