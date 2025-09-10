# API Examples

This document provides practical examples of using the Cursor Background Agents MCP Server.

## Getting Started

First, ensure your server is running with a valid Cursor API key:

```bash
export CURSOR_API_KEY="your-api-key-here"
npm start
```

The server will be available at `http://localhost:3000` by default.

## Example Requests

### 1. Get Available Tools (Manifest)

**Request:**
```bash
curl -X GET http://localhost:3000/manifest
```

**Response:**
```json
{
  "tools": [
    {
      "name": "launchAgent",
      "description": "Start a new background agent to work on a repository.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "prompt": {
            "type": "object",
            "properties": {
              "text": { "type": "string" },
              "images": { "type": "array" }
            },
            "required": ["text"]
          },
          "source": {
            "type": "object",
            "properties": {
              "repository": { "type": "string" },
              "ref": { "type": "string" }
            },
            "required": ["repository", "ref"]
          }
        },
        "required": ["prompt", "source"]
      }
    }
  ],
  "resources": []
}
```

### 2. Launch a New Agent

**Important Prerequisites:**
- The repository must be a real GitHub repository you have access to
- The Cursor GitHub App must be installed on the repository
- You must have a valid `CURSOR_API_KEY` set

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "launchAgent",
    "input": {
      "prompt": {
        "text": "Add comprehensive unit tests for the authentication module"
      },
      "source": {
        "repository": "https://github.com/microsoft/vscode",
        "ref": "main"
      }
    }
  }'
```

**Response:**
```json
{
  "id": "bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
  "name": "Add unit tests for authentication",
  "status": "CREATING",
  "source": {
    "repository": "https://github.com/microsoft/vscode",
    "ref": "main"
  },
  "target": {
    "branchName": "cursor/add-auth-tests-789",
    "url": "https://cursor.com/agents?id=bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
    "autoCreatePr": false
  },
  "createdAt": "2024-01-15T14:30:00Z"
}
```

### 3. List All Agents

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "listAgents",
    "input": {}
  }'
```

**Response:**
```json
{
  "agents": [
    {
      "id": "bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
      "name": "Add unit tests for authentication",
      "status": "RUNNING",
      "source": {
        "repository": "https://github.com/microsoft/vscode",
        "ref": "main"
      },
      "target": {
        "branchName": "cursor/add-auth-tests-789",
        "url": "https://cursor.com/agents?id=bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
        "prUrl": "https://github.com/microsoft/vscode/pull/42"
      },
      "summary": "Created comprehensive test suite for authentication module with 15 test cases",
      "createdAt": "2024-01-15T14:30:00Z"
    }
  ],
  "nextCursor": null
}
```

### 4. Add Follow-up Instructions

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "addFollowup",
    "input": {
      "agentId": "bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
      "prompt": {
        "text": "Also add integration tests for the OAuth flow"
      }
    }
  }'
```

**Response:**
```json
{
  "success": true
}
```

### 5. Get Agent Conversation History

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getAgentConversation",
    "input": {
      "agentId": "bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6"
    }
  }'
```

**Response:**
```json
{
  "id": "bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
  "messages": [
    {
      "id": "msg_001",
      "type": "user_message",
      "text": "Add comprehensive unit tests for the authentication module"
    },
    {
      "id": "msg_002",
      "type": "agent_message",
      "text": "I'll create comprehensive unit tests for your authentication module..."
    },
    {
      "id": "msg_003",
      "type": "user_message",
      "text": "Also add integration tests for the OAuth flow"
    }
  ]
}
```

### 6. Check Agent Status

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getAgentStatus",
    "input": {
      "agentId": "bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6"
    }
  }'
```

**Response:**
```json
{
  "id": "bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
  "name": "Add unit tests for authentication",
  "status": "COMPLETED",
  "source": {
    "repository": "https://github.com/microsoft/vscode",
    "ref": "main"
  },
  "target": {
    "branchName": "cursor/add-auth-tests-789",
    "url": "https://cursor.com/agents?id=bc-1eb2cd96-aa10-46a1-a4d9-dc5c911374f6",
    "prUrl": "https://github.com/microsoft/vscode/pull/42",
    "autoCreatePr": false
  },
  "summary": "Successfully created 18 unit tests and 5 integration tests for the authentication module, including OAuth flow testing",
  "createdAt": "2024-01-15T14:30:00Z"
}
```

### 7. List Available Models

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "listModels",
    "input": {}
  }'
```

**Response:**
```json
{
  "models": [
    {
      "name": "gpt-4",
      "recommended": true
    },
    {
      "name": "gpt-3.5-turbo",
      "recommended": false
    }
  ]
}
```

## Error Examples

### Repository Access Issues

#### Invalid Repository Format
**Problem:** Using short repository names or invalid URLs

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "launchAgent",
    "input": {
      "prompt": {"text": "Create a test file"},
      "source": {
        "repository": "cursor-background-agent-mcp",
        "ref": "main"
      }
    }
  }'
```

**Response:**
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Cursor API error: 400 Bad Request",
    "details": {
      "status": 400,
      "details": "{\"error\":\"Invalid repository URL: cursor-background-agent-mcp.\"}"
    }
  }
}
```

**Solution:** Always use the full GitHub URL format: `https://github.com/owner/repo`

#### Repository Access Denied
**Problem:** Repository doesn't exist or Cursor GitHub App not installed

**Response:**
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Cursor API error: 400 Bad Request",
    "details": {
      "status": 400,
      "details": "{\"error\":\"You do not have access to repository owner/repo, or the repository does not exist. If you believe you should have access, ensure the Cursor GitHub App is installed: https://cursor.com/api/auth/connect-github...\"}"
    }
  }
}
```

**Solution:**
1. Verify the repository exists and you have access
2. Install the Cursor GitHub App on the repository
3. Use a repository you own or have collaborator access to

### Authentication Issues

#### Missing or Invalid API Key
**Problem:** Calling `listModels` or other tools without proper authentication

**Response:**
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Cursor API error: 404 Not Found",
    "details": {
      "status": 404,
      "details": "{\"error\":\"Agent not found\"}"
    }
  }
}
```

**Solution:** Ensure `CURSOR_API_KEY` environment variable is set with a valid API key.

### Invalid Tool Name

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "invalidTool",
    "input": {}
  }'
```

**Response:**
```json
{
  "error": {
    "code": "TOOL_NOT_FOUND",
    "message": "Tool 'invalidTool' not found"
  }
}
```

### Invalid Input Schema

**Request:**
```bash
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "launchAgent",
    "input": {
      "prompt": "missing object structure"
    }
  }'
```

**Response:**
```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Input validation failed",
    "details": [
      {
        "instancePath": "/prompt",
        "schemaPath": "#/properties/prompt/type",
        "keyword": "type",
        "params": { "type": "object" },
        "message": "must be object"
      }
    ]
  }
}
```

### Missing API Key

If the server is started without a valid `CURSOR_API_KEY`:

**Response:**
```json
{
  "error": {
    "code": "AUTHENTICATION_FAILED",
    "message": "Invalid API key or authentication failed",
    "details": {
      "status": 401,
      "details": "Unauthorized"
    }
  }
}
```

## Integration Examples

### Using with MCP Client Libraries

#### JavaScript/Node.js
```javascript
const mcpClient = new MCPClient('http://localhost:3000');

// Get available tools
const manifest = await mcpClient.getManifest();

// Launch an agent
const result = await mcpClient.invokeTool('launchAgent', {
  prompt: { text: 'Fix all TypeScript errors in the codebase' },
  source: { repository: 'https://github.com/microsoft/vscode', ref: 'main' }
});

console.log('Agent launched:', result.id);
```

#### Python
```python
import requests

# Launch an agent
response = requests.post('http://localhost:3000/tool-invoke', json={
    'tool': 'launchAgent',
    'input': {
        'prompt': {'text': 'Optimize database queries for better performance'},
        'source': {'repository': 'https://github.com/microsoft/vscode', 'ref': 'main'}
    }
})

agent_info = response.json()
print(f"Agent {agent_info['id']} created: {agent_info['name']}")
```

### Using with AI Agent Frameworks

#### LangChain Integration
```python
from langchain.tools import Tool

def cursor_launch_agent(query: str) -> str:
    # Implementation to call MCP server
    response = requests.post('http://localhost:3000/tool-invoke', json={
        'tool': 'launchAgent',
        'input': {
            'prompt': {'text': query},
            'source': {'repository': 'https://github.com/microsoft/vscode', 'ref': 'main'}
        }
    })
    return f"Agent launched: {response.json()['id']}"

cursor_tool = Tool(
    name="cursor_launch_agent",
    description="Launch a Cursor background agent to work on code",
    func=cursor_launch_agent
)
```

## Best Practices

### For LLM Agents Using This Tool

1. **Repository Format**: Always use full GitHub URLs (`https://github.com/owner/repo`)
2. **Start Simple**: Test with a basic prompt first (e.g., "Create a test file")
3. **Check Prerequisites**: Verify you have access to the repository before launching agents
4. **Handle Errors**: Parse error messages for specific solutions (see Error Examples above)
5. **Wait for Completion**: Check agent status before adding follow-ups

### For General Usage

1. **Always check agent status** before adding follow-ups
2. **Use descriptive prompts** for better agent performance
3. **Monitor agent progress** through conversation history
4. **Handle errors gracefully** in your client code
5. **Set appropriate timeouts** for long-running operations

## Quick Start for LLM Agents

If you're an LLM trying to use this tool, follow these steps:

1. **First, verify you have a valid repository URL** (must start with `https://github.com/`)
2. **Launch an agent with a simple task first**:
   ```json
   {
     "tool": "launchAgent",
     "input": {
       "prompt": {"text": "Create a simple test file"},
       "source": {"repository": "https://github.com/microsoft/vscode", "ref": "main"}
     }
   }
   ```
3. **Check the agent status** using the returned `id`
4. **If you get repository access errors**, the repository may not exist or you may not have access

## Rate Limits

The Cursor API has rate limits. The MCP server will return appropriate error codes:

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Rate limit exceeded",
    "details": {
      "status": 429,
      "details": "Too Many Requests"
    }
  }
}
```

When you receive a rate limit error, implement exponential backoff in your client.