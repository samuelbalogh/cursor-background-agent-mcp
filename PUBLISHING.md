# Publishing Guide

## Local Testing (Immediate Use)

Since the package isn't published to npm yet, use the local configuration:

### Step 1: Replace the path in your `mcp_settings.json`

```json
{
  "cursor-background-agents": {
    "command": "node",
    "args": [
      "/path/to/your/cursor-background-agent-mcp/dist/mcpStdioServer.js"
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
      "getAgentConversation"
    ]
  }
}
```

### Step 2: Get the full path
```bash
cd /path/to/cursor-background-agent-mcp
pwd
# Use this full path + /dist/mcpStdioServer.js in the config above
```

## Publishing to npm (For Distribution)

### Prerequisites
- npm account
- npm CLI logged in (`npm login`)

### Step 1: Update package.json
```bash
# Change the package name to something unique if needed
# Update version, description, repository URLs
```

### Step 2: Test the package locally
```bash
npm run build
npm test
```

### Step 3: Publish
```bash
# Dry run first
npm publish --dry-run

# If everything looks good, publish
npm publish
```

### Step 4: After publishing, users can use:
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

### Testing manually
You can test the server works by running:
```bash
node test-mcp.js
```
This will show you if the MCP protocol is working correctly.