# MCP Server for Cursor Background Agents API – Planning & Schemas

## 1. Overview

This document synthesizes research and planning for building a robust Model Context Protocol (MCP) server that exposes the Cursor Background Agents API as tools/resources for LLMs.

---

## 2. MCP Server Architecture & Components

- **MCP Server**: Bridges LLMs and the Cursor Background Agents API, exposing API operations as MCP tools/resources.
- **Tool/Resource Definitions**: Each Cursor API endpoint is mapped to a tool/resource in the MCP server, following MCP schema conventions.
- **Authentication**: Secure handling of API keys (Bearer tokens) for all outgoing requests.
- **Schema Validation**: Input/output schemas for each tool/resource, ensuring reliable LLM interaction.
- **Error Handling**: Standardized error responses for failed API calls or invalid input.
- **Documentation**: Clear tool/resource descriptions for LLM discoverability and usage.

---

## 3. Tool/Resource Schemas

### 3.1 `launch_agent`
**Description:** Start a new background agent to work on a repository.

**Input Schema:**
```json
{
  "prompt": {
    "text": "string",
    "images": [
      {
        "data": "string (base64)",
        "dimension": { "width": 1024, "height": 768 }
      }
    ]
  },
  "source": {
    "repository": "string",
    "ref": "string"
  }
}
```

**Output Schema:**
```json
{
  "id": "string",
  "name": "string",
  "status": "string",
  "source": { "repository": "string", "ref": "string" },
  "target": {
    "branchName": "string",
    "url": "string",
    "autoCreatePr": "boolean"
  },
  "createdAt": "string"
}
```

---

### 3.2 `list_agents`
**Description:** List all background agents for the authenticated user.

**Input Schema:**  
_No input (other than authentication)._

**Output Schema:**
```json
{
  "agents": [
    {
      "id": "string",
      "name": "string",
      "status": "string",
      "source": { "repository": "string", "ref": "string" },
      "target": {
        "branchName": "string",
        "url": "string",
        "prUrl": "string",
        "autoCreatePr": "boolean"
      },
      "summary": "string",
      "createdAt": "string"
    }
  ],
  "nextCursor": "string"
}
```

---

### 3.3 `add_followup`
**Description:** Add a follow-up instruction to a running agent.

**Input Schema:**
```json
{
  "id": "string",
  "prompt": {
    "text": "string",
    "images": [
      {
        "data": "string (base64)",
        "dimension": { "width": 1024, "height": 768 }
      }
    ]
  }
}
```

**Output Schema:**  
_Empty or status confirmation._

---

### 3.4 `get_agent_status`
**Description:** Get the current status and results of a specific agent.

**Input Schema:**
```json
{
  "id": "string"
}
```

**Output Schema:**  
_Same as `launch_agent` output, with additional fields for summary, prUrl, etc._

---

### 3.5 `get_agent_conversation`
**Description:** Get the conversation history of a background agent.

**Input Schema:**
```json
{
  "id": "string"
}
```

**Output Schema:**
```json
{
  "id": "string",
  "messages": [
    {
      "id": "string",
      "type": "string",
      "text": "string"
    }
  ]
}
```

---

### 3.6 `list_models`
**Description:** List recommended models for background agents.

**Input Schema:**  
_No input (other than authentication)._

**Output Schema:**
```json
{
  "models": [
    { "name": "string", "recommended": "boolean" }
  ]
}
```

---

### 3.7 Error Schema (for all tools)
```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": "object"
  }
}
```

---

## 4. Authentication & Configuration

**API Key (Bearer Token) Management:**
- The MCP server requires a Cursor API key for all outgoing requests.
- **Recommended approaches:**
  - **Environment Variable:** Set `CURSOR_API_KEY` in the environment. The server reads this at startup.
  - **Config File:** Store the API key in a config file (e.g., `config.json` or `.env`). The server loads this at startup.
  - **Runtime Input:** Accept the API key as a command-line argument or prompt at startup (useful for local/dev use).
- **Best Practices:**
  - Never hardcode secrets in source code or commit them to version control.
  - Document the required environment variable/config in the server README.
  - Support hot-reloading or reloading config if possible (optional).
- **Usage Example:**
  - When making HTTP requests to the Cursor API, inject the header:
    ```
    Authorization: Bearer <CURSOR_API_KEY>
    ```

---

## 5. High-Level Architecture Diagram

```mermaid
flowchart TD
    LLM[LLM (Claude, GPT, etc.)]
    MCPServer[MCP Server<br/>Cursor Background Agents API]
    CursorAPI[Cursor Background Agents API]
    GitHub[GitHub Repository]
    subgraph " "
      LLM -- "MCP Tool Calls" --> MCPServer
      MCPServer -- "HTTP Requests (Bearer Auth)" --> CursorAPI
      CursorAPI -- "Repo Operations" --> GitHub
      CursorAPI -- "Status/Results" --> MCPServer
      MCPServer -- "Tool Responses" --> LLM
    end
```

---

## 6. Implementation Plan

1. **Scaffold MCP server** using a reference implementation (TypeScript or Python).
2. **Implement each tool/resource** as a handler that maps MCP input to Cursor API requests and returns standardized responses.
3. **Add authentication handling** and error management.
4. **Write schema definitions and documentation** for each tool/resource.
5. **Test with an LLM client** (e.g., Claude, GPT) to ensure discoverability and usability.

---

## 7. Next Steps

- Present plan to user for feedback and refinement
