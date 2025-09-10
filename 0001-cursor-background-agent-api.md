# Cursor Background Agents API – Comprehensive Documentation

## Overview

The Cursor Background Agents API allows you to programmatically create and manage AI-powered coding agents that work autonomously on your repositories. Use the API to respond to user feedback, fix bugs, update docs, and more.

### Key Features

- **Autonomous code generation**: Create agents that understand prompts and make codebase changes.
- **Repository integration**: Work directly with GitHub repositories.
- **Follow-up prompts**: Add instructions to running agents.
- **Usage-based pricing**: Pay only for tokens used.
- **Scalable**: Up to 256 active agents per API key.

---

## Authentication

All API requests require a Bearer token:

```
Authorization: Bearer YOUR_API_KEY
```

API keys are created in the [Cursor Dashboard → Integrations](https://cursor.com/dashboard?tab=integrations).

---

## API Endpoints

### 1. Launch an Agent

**POST** `/v0/agents`

Start a new background agent to work on your repository.

**Request Example:**
```bash
curl --request POST \
  --url https://api.cursor.com/v0/agents \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
    "prompt": {
      "text": "Add a README.md file with installation instructions",
      "images": [
        {
          "data": "iVBORw0KGgoAAAANSUhEUgAA...",
          "dimension": { "width": 1024, "height": 768 }
        }
      ]
    },
    "source": {
      "repository": "https://github.com/your-org/your-repo",
      "ref": "main"
    }
  }'
```

**Response Example:**
```json
{
  "id": "bc_abc123",
  "name": "Add README Documentation",
  "status": "CREATING",
  "source": { "repository": "https://github.com/your-org/your-repo", "ref": "main" },
  "target": {
    "branchName": "cursor/add-readme-1234",
    "url": "https://cursor.com/agents?id=bc_abc123",
    "autoCreatePr": false
  },
  "createdAt": "2024-01-15T10:30:00Z"
}
```

---

### 2. List Agents

**GET** `/v0/agents`

Retrieve a paginated list of all background agents for the authenticated user.

**Response Example:**
```json
{
  "agents": [
    {
      "id": "bc_abc123",
      "name": "Add README Documentation",
      "status": "RUNNING",
      "source": { "repository": "https://github.com/your-org/your-repo", "ref": "main" },
      "target": {
        "branchName": "cursor/add-readme-1234",
        "url": "https://cursor.com/agents?id=bc_abc123",
        "prUrl": "https://github.com/your-org/your-repo/pull/1234",
        "autoCreatePr": false
      },
      "summary": "Added README.md with installation instructions and usage examples",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "nextCursor": "bc_def456"
}
```

---

### 3. List Models

**GET** `/v0/agents/models`

Retrieve a list of recommended models for background agents.

**Response Example:**
```json
{
  "models": [
    { "name": "gpt-4", "recommended": true },
    { "name": "gpt-3.5", "recommended": false }
  ]
}
```

---

### 4. Add Follow-up

**POST** `/v0/agents/{id}/followup`

Send an additional instruction to a running background agent.

**Request Example:**
```bash
curl --request POST \
  --url https://api.cursor.com/v0/agents/{id}/followup \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
    "prompt": {
      "text": "Also add a section about troubleshooting",
      "images": [
        {
          "data": "iVBORw0KGgoAAAANSUhEUgAA...",
          "dimension": { "width": 1024, "height": 768 }
        }
      ]
    }
  }'
```

---

### 5. Get Agent Conversation

**GET** `/v0/agents/{id}/conversation`

Retrieve the conversation history of a background agent.

**Request Example:**
```bash
curl --request GET \
  --url https://api.cursor.com/v0/agents/{id}/conversation \
  --header 'Authorization: Bearer <token>'
```

**Response Example:**
```json
{
  "id": "bc_abc123",
  "messages": [
    {
      "id": "msg_123",
      "type": "user_message",
      "text": "Add a README.md file with installation instructions"
    }
  ]
}
```

---

### 6. Get Agent Status/Results

**GET** `/v0/agents/{id}`

Get the current status and results of a specific background agent.

**Response Example:**
```json
{
  "id": "bc_abc123",
  "name": "Add README Documentation",
  "status": "RUNNING",
  "source": { "repository": "https://github.com/your-org/your-repo", "ref": "main" },
  "target": {
    "branchName": "cursor/add-readme-1234",
    "url": "https://cursor.com/agents?id=bc_abc123",
    "prUrl": "https://github.com/your-org/your-repo/pull/1234",
    "autoCreatePr": false
  },
  "summary": "Added README.md with installation instructions and usage examples",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

---

## Additional Resources

- [Background Agents Overview](https://docs.cursor.com/en/background-agent)
- [API Reference](https://docs.cursor.com/en/background-agent/api/overview)
- [Pricing](https://docs.cursor.com/en/account/pricing#background-agent)
- [Discord #background-agent](https://discord.gg/jfgpZtYpmb)
- [Support Email](mailto:background-agent-feedback@cursor.com)