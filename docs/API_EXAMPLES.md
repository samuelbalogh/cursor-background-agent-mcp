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
        "repository": "https://github.com/myorg/myproject",
        "ref": "main"
      }
    }
  }'
```

**Response:**
```json
{
  "id": "bc_agent_123456",
  "name": "Add unit tests for authentication",
  "status": "CREATING",
  "source": {
    "repository": "https://github.com/myorg/myproject",
    "ref": "main"
  },
  "target": {
    "branchName": "cursor/add-auth-tests-789",
    "url": "https://cursor.com/agents?id=bc_agent_123456",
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
      "id": "bc_agent_123456",
      "name": "Add unit tests for authentication",
      "status": "RUNNING",
      "source": {
        "repository": "https://github.com/myorg/myproject",
        "ref": "main"
      },
      "target": {
        "branchName": "cursor/add-auth-tests-789",
        "url": "https://cursor.com/agents?id=bc_agent_123456",
        "prUrl": "https://github.com/myorg/myproject/pull/42"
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
      "agentId": "bc_agent_123456",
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
      "agentId": "bc_agent_123456"
    }
  }'
```

**Response:**
```json
{
  "id": "bc_agent_123456",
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
      "agentId": "bc_agent_123456"
    }
  }'
```

**Response:**
```json
{
  "id": "bc_agent_123456",
  "name": "Add unit tests for authentication",
  "status": "COMPLETED",
  "source": {
    "repository": "https://github.com/myorg/myproject",
    "ref": "main"
  },
  "target": {
    "branchName": "cursor/add-auth-tests-789",
    "url": "https://cursor.com/agents?id=bc_agent_123456",
    "prUrl": "https://github.com/myorg/myproject/pull/42",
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
  source: { repository: 'https://github.com/myorg/myproject', ref: 'main' }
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
        'source': {'repository': 'https://github.com/myorg/myproject', 'ref': 'main'}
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
            'source': {'repository': 'https://github.com/myorg/myproject', 'ref': 'main'}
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

1. **Always check agent status** before adding follow-ups
2. **Use descriptive prompts** for better agent performance
3. **Monitor agent progress** through conversation history
4. **Handle errors gracefully** in your client code
5. **Set appropriate timeouts** for long-running operations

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