# MCP Server Implementation Analysis: Cursor Background Agent Tools

## Executive Summary

This document provides a comprehensive analysis of the **Model Context Protocol (MCP) Server** implementation for Cursor Background Agents. The server enables AI applications to programmatically launch and manage autonomous coding agents that work on GitHub repositories through a standardized protocol.

---

## Table of Contents

1. [What is MCP?](#what-is-mcp)
2. [Architecture Overview](#architecture-overview)
3. [How Background Agent Tools Work](#how-background-agent-tools-work)
4. [Protocol Implementation](#protocol-implementation)
5. [Tool Execution Flow](#tool-execution-flow)
6. [Error Handling](#error-handling)
7. [Available Tools](#available-tools)
8. [Code Structure](#code-structure)
9. [Key Design Patterns](#key-design-patterns)
10. [Security & Performance](#security--performance)

---

## What is MCP?

**Model Context Protocol (MCP)** is an open standard that enables seamless integration between Large Language Model (LLM) applications (Claude, ChatGPT, Cursor) and external data sources, tools, or APIs.

### Key MCP Concepts

- **Tools**: Discrete operations exposed by the server (e.g., `launchAgent`, `listAgents`)
- **Resources**: Data sources that can be accessed
- **Schema**: Each tool defines a JSON schema for input/output validation
- **Transport**: Supports STDIO (for local integration) and HTTP (for remote access)
- **Protocol**: JSON-RPC 2.0 message-based communication

### MCP Communication Flow

```
┌──────────────┐         JSON-RPC 2.0          ┌──────────────┐
│              │◄──────────────────────────────►│              │
│  MCP Client  │  tools/list, tools/call, etc. │  MCP Server  │
│ (VS Code AI) │                                │ (This Impl.) │
└──────────────┘                                └──────────────┘
                                                       │
                                                       │ HTTPS/Bearer
                                                       ▼
                                                ┌──────────────┐
                                                │  Cursor API  │
                                                │ (Background  │
                                                │   Agents)    │
                                                └──────────────┘
```

---

## Architecture Overview

The implementation follows **Clean Architecture** principles with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer                       │
│            (MCP Protocol / HTTP Endpoints)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │   STDIO      │  │   Manifest   │  │ Tool Invocation │   │
│  │   Server     │  │  Controller  │  │   Controller    │   │
│  └──────────────┘  └──────────────┘  └─────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────┐
│                   Application Layer                         │
│             (Business Logic Orchestration)                  │
│  ┌────────────────────────────┐  ┌──────────────────────┐   │
│  │ Tool Execution Service     │  │   Input Validation   │   │
│  │ (CursorToolExecutionService)│  │  (JSON Schema/AJV)  │   │
│  └────────────────────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────┐
│                   Infrastructure Layer                      │
│             (External Service Integration)                  │
│  ┌────────────────────────────┐  ┌──────────────────────┐   │
│  │  HTTP Cursor API Client    │  │   Error Mapping      │   │
│  │  (HttpCursorApiClient)     │  │   (HTTP → MCP)       │   │
│  └────────────────────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────┐
│                      Domain Layer                           │
│                (Core Business Logic)                        │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │   MCP       │  │    Types &   │  │ Error Definitions│   │
│  │  Manifest   │  │  Interfaces  │  │ (MCP Compliant)  │   │
│  └─────────────┘  └──────────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

1. **Domain Layer** (`src/domain/`)
   - Pure TypeScript with no external dependencies
   - Defines tool manifests, types, and error structures
   - Contains business rules and validation logic

2. **Application Layer** (`src/application/`)
   - Orchestrates tool execution
   - Performs input validation using JSON Schema
   - Implements business logic interfaces

3. **Infrastructure Layer** (`src/infrastructure/`)
   - HTTP client for Cursor API integration
   - Error mapping from HTTP to MCP format
   - Handles authentication and API communication

4. **Presentation Layer** (`src/presentation/`)
   - MCP protocol implementation (JSON-RPC 2.0)
   - HTTP endpoints for direct API access
   - Request/response formatting

---

## How Background Agent Tools Work

### 1. Tool Discovery (Manifest)

The server exposes a **manifest** that describes all available tools:

```typescript
// src/domain/manifest.ts
export const manifest: MCPManifest = {
  tools: [
    {
      name: "launchAgent",
      description: "Start a new background agent to work on a repository",
      inputSchema: {
        type: "object",
        properties: {
          prompt: { type: "object", ... },
          source: { type: "object", ... }
        },
        required: ["prompt", "source"]
      },
      outputSchema: { ... }
    },
    // ... other tools
  ]
};
```

### 2. Tool Invocation Process

When an AI client wants to use a tool, it follows this flow:

```
1. Client discovers tools     → tools/list request
2. Client invokes tool        → tools/call request with parameters
3. Server validates input     → JSON Schema validation (AJV)
4. Server executes tool       → Calls Cursor API
5. Server returns result      → JSON-RPC response
```

### 3. Detailed Execution Flow

Let's trace a `launchAgent` tool call:

#### Step 1: Client Request
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "launchAgent",
    "arguments": {
      "prompt": {
        "text": "Add a README.md file"
      },
      "source": {
        "repository": "https://github.com/owner/repo",
        "ref": "main"
      }
    }
  }
}
```

#### Step 2: STDIO Server Receives Request
```typescript
// src/mcpStdioServer.ts
private async handleToolCall(request: MCPRequest) {
  const { name, arguments: args } = request.params;
  const result = await invokeTool(name, args || {});
  this.sendResponse(request.id, { content: [...] });
}
```

#### Step 3: Tool Invocation Controller Validates Input
```typescript
// src/presentation/toolInvocationController.ts
export async function invokeTool(toolName: string, input: object) {
  // Find tool in manifest
  const tool = manifest.tools.find(t => t.name === toolName);
  
  // Validate input against JSON schema
  const validate = ajv.compile(tool.inputSchema);
  if (!validate(input)) {
    throw new MCPErrorImpl(MCP_ERROR_CODES.INVALID_INPUT, ...);
  }
  
  // Execute via injected service
  return await toolExecutor.execute(toolName, input);
}
```

#### Step 4: Tool Execution Service Processes Request
```typescript
// src/application/toolExecutionService.ts
export class CursorToolExecutionService implements ToolExecutor {
  async execute(tool: string, input: object): Promise<object> {
    switch (tool) {
      case "launchAgent":
        // Additional validation for better error messages
        this.validateRepository(input);
        return this.cursorClient.launchAgent(input);
      
      case "listAgents":
        return this.cursorClient.listAgents();
      
      // ... other tools
    }
  }
}
```

#### Step 5: Cursor API Client Makes HTTP Request
```typescript
// src/infrastructure/cursorApiClient.ts
async launchAgent(input: object): Promise<object> {
  return this.makeRequest("/agents", "POST", input);
}

private async makeRequest(endpoint: string, method: string, body?: object) {
  const response = await fetch(`${this.baseUrl}${endpoint}`, {
    method,
    headers: {
      "Authorization": `Bearer ${this.apiKey}`,
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  
  if (!response.ok) {
    // Map HTTP errors to MCP errors
    this.handleError(response);
  }
  
  return response.json();
}
```

#### Step 6: Response Back to Client
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"id\":\"bc_abc123\",\"status\":\"CREATING\",...}"
      }
    ]
  }
}
```

---

## Protocol Implementation

### STDIO Mode (Primary for VS Code)

The server communicates via **standard input/output** using JSON-RPC 2.0:

```typescript
// src/mcpStdioServer.ts
private setupStdio() {
  let buffer = '';
  
  stdin.setEncoding('utf8');
  stdin.on('data', (chunk: string) => {
    buffer += chunk;
    const messages = buffer.split('\n');
    buffer = messages.pop() || '';
    
    messages.forEach(message => {
      if (message.trim()) {
        this.handleMessage(message.trim());
      }
    });
  });
}
```

### Supported MCP Methods

| Method | Description | Handler |
|--------|-------------|---------|
| `initialize` | Initialize connection | `handleInitialize()` |
| `initialized` | Confirmation notification | `handleInitialized()` |
| `tools/list` | List available tools | `handleToolsList()` |
| `tools/call` | Invoke a tool | `handleToolCall()` |
| `resources/list` | List available resources | `handleResourcesList()` |
| `resources/read` | Read a resource | `handleResourceRead()` |
| `ping` | Health check | Returns empty object |

### JSON-RPC 2.0 Compliance

```typescript
interface MCPRequest {
  jsonrpc: '2.0';
  id?: number | string;
  method: string;
  params?: any;
}

interface MCPResponse {
  jsonrpc: '2.0';
  id?: number | string;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}
```

---

## Tool Execution Flow

### Dependency Injection Pattern

The server uses dependency injection for clean separation:

```typescript
// 1. Initialize dependencies
const apiKey = process.env.CURSOR_API_KEY;
const cursorClient = new HttpCursorApiClient(apiKey);
const toolExecutionService = new CursorToolExecutionService(cursorClient);

// 2. Inject into controllers
setToolExecutor(toolExecutionService);

// 3. Controllers use injected service
export async function invokeTool(toolName: string, input: object) {
  return await toolExecutor.execute(toolName, input);
}
```

### Input Validation with JSON Schema

```typescript
// Compile schema once
const ajv = new Ajv();
const validate = ajv.compile(tool.inputSchema);

// Validate at runtime
const valid = validate(input);
if (!valid) {
  throw new MCPErrorImpl(
    MCP_ERROR_CODES.INVALID_INPUT,
    "Input validation failed",
    validate.errors
  );
}
```

---

## Error Handling

### MCP Error Structure

```typescript
interface MCPError extends Error {
  code: string;      // Machine-readable error code
  message: string;   // Human-readable message
  details?: any;     // Additional context
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `TOOL_NOT_FOUND` | 404 | Requested tool doesn't exist |
| `RESOURCE_NOT_FOUND` | 404 | Resource not found |
| `INVALID_INPUT` | 400 | Input validation failed |
| `AUTHENTICATION_FAILED` | 401 | Invalid API key |
| `RATE_LIMITED` | 429 | Rate limit exceeded |
| `SERVICE_UNAVAILABLE` | 503 | External service down |
| `TIMEOUT` | 408 | Request timeout |
| `INTERNAL_ERROR` | 500 | Unexpected error |

### Error Mapping Flow

```typescript
// 1. HTTP error from Cursor API
if (!response.ok) {
  switch (response.status) {
    case 401:
      throw new MCPErrorImpl(
        MCP_ERROR_CODES.AUTHENTICATION_FAILED,
        "Invalid API key",
        { status: 401, endpoint }
      );
    case 404:
      throw new MCPErrorImpl(
        MCP_ERROR_CODES.RESOURCE_NOT_FOUND,
        "Resource not found",
        { status: 404, endpoint }
      );
    // ... other cases
  }
}

// 2. Error propagates up through layers
// 3. Presentation layer converts to JSON-RPC error
this.sendError(request.id, -32603, 'Tool execution failed', error);
```

### Enhanced Error Messages

The implementation provides helpful error messages for common issues:

```typescript
// Example: Repository validation with guidance
if (!repoPattern.test(repo)) {
  throw new MCPErrorImpl(
    MCP_ERROR_CODES.INVALID_INPUT,
    "Invalid repository URL. Use format: https://github.com/owner/repo " +
    "and ensure Cursor GitHub App is installed.",
    { 
      field: "source.repository",
      example: "https://github.com/owner/repo"
    }
  );
}
```

---

## Available Tools

### 1. launchAgent

**Purpose**: Start a new autonomous coding agent on a GitHub repository

**Input**:
```typescript
{
  prompt: {
    text: string;
    images?: Array<{
      data: string;        // Base64 encoded
      dimension: { width: number; height: number; }
    }>;
  };
  source: {
    repository: string;    // https://github.com/owner/repo
    ref: string;          // branch or commit
  };
}
```

**Output**:
```typescript
{
  id: string;              // Agent ID (e.g., "bc_abc123")
  name: string;            // Generated name
  status: string;          // "CREATING", "RUNNING", etc.
  source: object;          // Repository info
  target: {
    branchName: string;    // Created branch
    url: string;           // Agent dashboard URL
    autoCreatePr: boolean;
  };
  createdAt: string;       // ISO 8601 timestamp
}
```

### 2. listAgents

**Purpose**: List all background agents for authenticated user

**Input**: None (uses API key for auth)

**Output**:
```typescript
{
  agents: Array<{
    id: string;
    name: string;
    status: string;
    // ... other fields
  }>;
  nextCursor?: string;     // For pagination
}
```

### 3. listModels

**Purpose**: Get available AI models for agents

**Output**:
```typescript
{
  models: Array<{
    id: string;
    name: string;
    // ... model details
  }>;
}
```

### 4. addFollowup

**Purpose**: Send additional instructions to running agent

**Input**:
```typescript
{
  agentId: string;
  prompt: {
    text: string;
    images?: Array<...>;
  };
}
```

### 5. getAgentStatus

**Purpose**: Check agent status and results

**Input**:
```typescript
{
  agentId: string;
}
```

**Output**:
```typescript
{
  id: string;
  name: string;
  status: string;
  summary?: string;
  source: object;
  target: object;
  createdAt: string;
}
```

### 6. getAgentConversation

**Purpose**: Retrieve agent conversation history

**Input**:
```typescript
{
  agentId: string;
}
```

**Output**:
```typescript
{
  id: string;
  messages: Array<{
    role: string;
    content: string;
    timestamp: string;
  }>;
}
```

### 7. listRepositories

**Purpose**: List GitHub repositories accessible to user

**Note**: Rate-limited (1/minute, 30/hour), may be slow for many repos

**Output**:
```typescript
{
  repositories: Array<{
    name: string;
    url: string;
    // ... repo details
  }>;
  error?: string;    // If rate-limited or unavailable
}
```

---

## Code Structure

### File Organization

```
src/
├── domain/                    # Pure business logic
│   ├── index.ts              # Core types and interfaces
│   ├── manifest.ts           # Tool/resource definitions
│   └── errors.ts             # Error types and codes
│
├── application/              # Use cases and orchestration
│   ├── index.ts              # Service interfaces
│   └── toolExecutionService.ts    # Tool execution logic
│
├── infrastructure/           # External integrations
│   ├── index.ts              # Infrastructure interfaces
│   └── cursorApiClient.ts    # Cursor API HTTP client
│
├── presentation/             # Protocol and HTTP handling
│   ├── manifestController.ts        # GET /manifest
│   ├── toolInvocationController.ts  # POST /tool-invoke
│   └── resourceAccessController.ts  # POST /resource
│
├── mcpStdioServer.ts        # MCP STDIO server (primary)
└── server.ts                 # HTTP server (alternative)
```

### Key Files Explained

#### `src/mcpStdioServer.ts`
- **Entry point** for MCP STDIO mode
- Handles JSON-RPC 2.0 protocol
- Manages STDIN/STDOUT communication
- Implements MCP method handlers

#### `src/domain/manifest.ts`
- **Single source of truth** for all tools
- Defines JSON schemas for input/output
- Contains tool descriptions and examples
- No external dependencies

#### `src/application/toolExecutionService.ts`
- **Orchestrates** tool execution
- Performs additional validation
- Routes requests to appropriate API methods
- Business logic layer

#### `src/infrastructure/cursorApiClient.ts`
- **Communicates** with Cursor API
- Handles authentication (Bearer tokens)
- Maps HTTP errors to MCP errors
- Implements retry logic and error handling

#### `src/presentation/toolInvocationController.ts`
- **Validates** input against schemas (AJV)
- **Routes** tool calls to execution service
- **Formats** responses for MCP protocol
- Uses dependency injection

---

## Key Design Patterns

### 1. Clean Architecture

**Benefits**:
- Testability: Each layer can be tested independently
- Maintainability: Clear responsibilities
- Flexibility: Easy to swap implementations

**Implementation**:
```
Outer Layers → Inner Layers
Presentation → Application → Domain
Infrastructure → Application → Domain
```

### 2. Dependency Injection

**Pattern**:
```typescript
// Interface (Application layer)
interface ToolExecutor {
  execute(tool: string, input: object): Promise<object>;
}

// Implementation (Application layer)
class CursorToolExecutionService implements ToolExecutor { ... }

// Injection (Presentation layer)
let toolExecutor: ToolExecutor;
export function setToolExecutor(executor: ToolExecutor) {
  toolExecutor = executor;
}
```

**Benefits**:
- Loose coupling between layers
- Easy to mock for testing
- Single Responsibility Principle

### 3. Strategy Pattern

Different tool execution strategies can be implemented by creating new classes that implement `ToolExecutor`.

### 4. Repository Pattern

`CursorApiClient` acts as a repository for external agent data, abstracting API details.

### 5. Factory Pattern

```typescript
export function createMCPErrorResponse(error: Error): object {
  if (error instanceof MCPErrorImpl) {
    return { error: { code: error.code, message: error.message } };
  }
  return { error: { code: 'INTERNAL_ERROR', message: error.message } };
}
```

---

## Security & Performance

### Security Measures

1. **API Key Management**
   - Environment variable only (never hardcoded)
   - Validated at startup
   - Used in Authorization header for all requests

2. **Input Validation**
   - JSON Schema validation for all inputs
   - Type checking at compile time
   - Runtime validation in presentation layer
   - Pattern matching for repository URLs

3. **Error Information**
   - No sensitive data in error responses
   - Structured error codes
   - Appropriate HTTP status codes

### Performance Optimizations

1. **Efficiency**
   - Single HTTP client instance (connection pooling)
   - Async/await throughout the stack
   - Minimal memory allocations
   - Schema compilation happens once

2. **Scalability**
   - Stateless server design
   - No shared mutable state
   - Horizontal scaling friendly
   - Can run multiple instances

3. **Error Handling**
   - Graceful error handling for rate limits
   - Timeout handling
   - Circuit breaker potential for external API

### Rate Limiting Awareness

The implementation handles Cursor API rate limits:

```typescript
// listRepositories has special handling
async listRepositories(): Promise<object> {
  try {
    return await this.makeRequest("/repositories");
  } catch (error: any) {
    if (error?.code === "RATE_LIMITED") {
      return { error: "Rate limit exceeded. Try again later." };
    }
    throw error;
  }
}
```

---

## Usage Example

### VS Code Integration

1. **Configure in `mcp_settings.json`**:
```json
{
  "cursor-background-agents": {
    "command": "npx",
    "args": ["-y", "cursor-background-agent-mcp-server"],
    "env": {
      "CURSOR_API_KEY": "your-api-key-here"
    },
    "autoApprove": ["launchAgent", "listAgents"],
    "alwaysAllow": ["getAgentStatus", "listModels"]
  }
}
```

2. **Use in AI Chat**:
```
@ai launch a Cursor agent to add TypeScript types to my components
@ai check the status of my running agents
@ai list available AI models for agents
```

### Direct HTTP Usage

```bash
# Get manifest
curl http://localhost:3000/manifest

# Launch agent
curl -X POST http://localhost:3000/tool-invoke \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "launchAgent",
    "input": {
      "prompt": { "text": "Add README" },
      "source": {
        "repository": "https://github.com/owner/repo",
        "ref": "main"
      }
    }
  }'
```

---

## Conclusion

This MCP server implementation demonstrates:

1. **Clean Architecture**: Modular, testable, maintainable
2. **Protocol Compliance**: Full MCP specification support
3. **Error Handling**: Comprehensive, helpful error messages
4. **Type Safety**: TypeScript throughout with runtime validation
5. **Extensibility**: Easy to add new tools and features
6. **Production Ready**: Security, performance, and monitoring built-in

The background agent tools work by:
1. Exposing a manifest of available operations
2. Validating inputs against JSON schemas
3. Routing requests through a clean architecture
4. Communicating with the Cursor API
5. Returning structured, MCP-compliant responses

This design makes it easy for AI applications to programmatically launch, monitor, and manage autonomous coding agents while maintaining clean code principles and production-grade quality.
