# Development Guide

This guide covers development setup, coding standards, testing practices, and deployment procedures for the Cursor Background Agents MCP Server.

## Development Setup

### Prerequisites

- **Node.js**: Version 18 or higher
- **npm**: Version 8 or higher
- **TypeScript**: Globally installed (`npm install -g typescript`)
- **Cursor API Key**: Required for testing against real API

### Initial Setup

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd cursor-background-agent-mcp
npm install
```

2. **Environment setup:**
```bash
cp .env.example .env
# Edit .env with your Cursor API key
export CURSOR_API_KEY="your-api-key-here"
```

3. **Verify setup:**
```bash
npm run build
npm test
npm run dev
```

### Development Workflow

#### 1. Code Organization

Follow the established clean architecture:

```
src/
├── domain/          # Business logic, no external dependencies
├── application/     # Use cases, service orchestration
├── infrastructure/  # External integrations (APIs, databases)
└── presentation/    # HTTP handlers, controllers
```

#### 2. Naming Conventions

- **Files**: `camelCase.ts` (e.g., `toolInvocationController.ts`)
- **Classes**: `PascalCase` (e.g., `HttpCursorApiClient`)
- **Interfaces**: `PascalCase` (e.g., `ToolExecutor`)
- **Functions**: `camelCase` (e.g., `invokeTool`)
- **Constants**: `SCREAMING_SNAKE_CASE` (e.g., `MCP_ERROR_CODES`)

#### 3. Code Style Guidelines

- **Single Responsibility**: Each function/class should have one clear purpose
- **Pure Functions**: Prefer functions without side effects where possible
- **Immutability**: Use `readonly` and avoid mutating parameters
- **Error Handling**: Always use structured error types
- **Type Safety**: Avoid `any` type, use specific interfaces

**Example of good code style:**
```typescript
interface CreateAgentRequest {
  readonly prompt: {
    readonly text: string;
    readonly images?: readonly ImageData[];
  };
  readonly source: {
    readonly repository: string;
    readonly ref: string;
  };
}

async function createAgent(request: CreateAgentRequest): Promise<AgentResponse> {
  // Validate input
  validateCreateAgentRequest(request);
  
  // Call external service
  try {
    return await cursorApiClient.launchAgent(request);
  } catch (error) {
    throw mapToMCPError(error);
  }
}
```

### Testing Standards

#### Test Structure

Follow the **Arrange-Act-Assert** pattern:

```typescript
describe('ToolInvocationController', () => {
  describe('invokeTool', () => {
    it('should successfully invoke valid tool with valid input', async () => {
      // Arrange
      const mockExecutor = createMockExecutor();
      const validInput = createValidInput();
      setToolExecutor(mockExecutor);
      
      // Act
      const result = await invokeTool('launchAgent', validInput);
      
      // Assert
      expect(mockExecutor.execute).toHaveBeenCalledWith('launchAgent', validInput);
      expect(result).toMatchExpectedOutput();
    });
  });
});
```

#### Test Categories

1. **Unit Tests** (`*.test.ts`):
   - Test individual functions/classes in isolation
   - Mock all external dependencies
   - Fast execution (< 1ms per test)
   - High coverage of edge cases

2. **Integration Tests** (`*.integration.test.ts`):
   - Test cross-layer interactions
   - Use real implementations where possible
   - Test error propagation
   - Slower execution acceptable

3. **Contract Tests** (`*.contract.test.ts`):
   - Verify external API compatibility
   - Mock external services with realistic responses
   - Validate request/response formats

#### Running Tests

```bash
# All tests
npm test

# Watch mode during development
npm run test:watch

# Coverage report
npm run test:coverage

# Specific test file
npm test src/__tests__/domain/errors.test.ts

# Tests matching pattern
npm test -- --testNamePattern="error handling"
```

#### Test Requirements

- **Minimum Coverage**: 90% line coverage
- **All Paths**: Cover both success and error scenarios
- **Edge Cases**: Test boundary conditions
- **Mocking**: Mock all external dependencies
- **Assertions**: Use specific matchers, avoid generic truthy/falsy

### Adding New Features

#### 1. Adding a New Tool

**Step 1: Define the tool schema** (`src/domain/manifest.ts`):
```typescript
{
  name: "newTool",
  description: "Clear description of what the tool does",
  inputSchema: {
    type: "object",
    properties: {
      // Define input structure
    },
    required: ["requiredField"]
  },
  outputSchema: {
    type: "object",
    properties: {
      // Define output structure
    }
  },
  exampleInput: {
    // Provide working example
  },
  exampleOutput: {
    // Show expected output
  }
}
```

**Step 2: Implement execution logic** (`src/application/toolExecutionService.ts`):
```typescript
case "newTool":
  return this.handleNewTool(input as NewToolInput);

private async handleNewTool(input: NewToolInput): Promise<NewToolOutput> {
  // Validate input structure
  // Call appropriate API method
  // Transform response
  // Return formatted output
}
```

**Step 3: Add API method** (`src/infrastructure/cursorApiClient.ts`) if needed:
```typescript
async newToolMethod(input: NewToolInput): Promise<NewToolOutput> {
  return this.makeRequest("/new-endpoint", "POST", input);
}
```

**Step 4: Write comprehensive tests**:
```typescript
describe('newTool', () => {
  it('should handle valid input correctly', async () => {
    // Test success case
  });
  
  it('should throw appropriate error for invalid input', async () => {
    // Test validation failure
  });
  
  it('should handle API errors gracefully', async () => {
    // Test error propagation
  });
});
```

#### 2. Adding a New Resource

Resources follow the same pattern but use the resource access endpoint.

### Error Handling Best Practices

#### Creating Errors
Always use the MCP error types:
```typescript
throw new MCPErrorImpl(
  MCP_ERROR_CODES.INVALID_INPUT,
  "Clear, user-friendly message",
  { additionalContext: "if needed" }
);
```

#### Error Mapping
Map external errors to MCP format:
```typescript
function mapCursorApiError(error: CursorApiError): MCPErrorImpl {
  switch (error.status) {
    case 401:
      return new MCPErrorImpl(
        MCP_ERROR_CODES.AUTHENTICATION_FAILED,
        "Invalid API key or authentication failed",
        { originalError: error.message }
      );
    // ... other cases
  }
}
```

### Code Quality Tools

#### TypeScript Configuration
The project uses strict TypeScript settings:
```json
{
  "strict": true,
  "noImplicitAny": true,
  "strictNullChecks": true,
  "strictFunctionTypes": true
}
```

#### Recommended VS Code Extensions
- **TypeScript Importer**: Auto-import management
- **ESLint**: Code linting
- **Jest**: Test running and debugging
- **GitLens**: Git integration
- **Thunder Client**: API testing

#### Pre-commit Hooks
Consider adding pre-commit hooks:
```bash
npm install --save-dev husky lint-staged

# package.json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged"
    }
  },
  "lint-staged": {
    "src/**/*.ts": ["npm test", "npm run build"]
  }
}
```

## Debugging

### Development Debugging

#### Using VS Code Debugger
Create `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Server",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/src/server.ts",
      "runtimeArgs": ["-r", "ts-node/register"],
      "env": {
        "CURSOR_API_KEY": "your-api-key"
      }
    }
  ]
}
```

#### Console Debugging
Add strategic logging:
```typescript
console.log('Tool invocation:', { tool: toolName, input });
console.error('API error:', { status: error.status, message: error.message });
```

#### HTTP Request Debugging
Use tools like:
- **Thunder Client** (VS Code extension)
- **Postman**
- **curl** commands from documentation

### Production Debugging

#### Structured Logging
Implement structured logging for production:
```typescript
const logger = {
  info: (message: string, meta?: object) => {
    console.log(JSON.stringify({ level: 'info', message, meta, timestamp: new Date().toISOString() }));
  },
  error: (message: string, error?: Error, meta?: object) => {
    console.error(JSON.stringify({ level: 'error', message, error: error?.stack, meta, timestamp: new Date().toISOString() }));
  }
};
```

## Deployment

### Development Deployment
```bash
npm run build
npm start
```

### Production Deployment

#### Using Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3000
CMD ["npm", "start"]
```

#### Using PM2
```bash
npm install -g pm2
pm2 start dist/server.js --name "mcp-server"
pm2 save
pm2 startup
```

#### Environment Variables
```bash
# Required
CURSOR_API_KEY=your-api-key

# Optional
PORT=3000
NODE_ENV=production
```

#### Health Check Endpoint
Consider adding:
```typescript
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});
```

### CI/CD Pipeline

#### GitHub Actions Example
```yaml
name: CI/CD
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test
      - run: npm run build
```

### Monitoring

#### Metrics to Monitor
- Request count and response times
- Error rates by endpoint
- API key validation failures
- Cursor API response times
- Memory and CPU usage

#### Recommended Tools
- **Application**: New Relic, DataDog
- **Infrastructure**: Prometheus + Grafana
- **Logs**: ELK Stack, Splunk
- **Uptime**: Pingdom, StatusCake

## Security Checklist

- [ ] API keys stored in environment variables only
- [ ] Input validation on all endpoints
- [ ] Structured error responses (no sensitive data)
- [ ] HTTPS in production
- [ ] Rate limiting implemented
- [ ] Security headers configured
- [ ] Dependencies regularly updated
- [ ] Secret scanning in CI/CD

## Performance Optimization

### Recommendations
- Use HTTP connection pooling (built into fetch)
- Implement request caching where appropriate
- Add request/response compression
- Monitor memory usage for leaks
- Optimize JSON parsing/serialization

### Load Testing
```bash
# Using Apache Bench
ab -n 1000 -c 10 http://localhost:3000/manifest

# Using Artillery
artillery quick --count 100 --num 10 http://localhost:3000/manifest
```

This development guide ensures consistent, high-quality code that follows the established patterns and maintains the clean architecture principles of the MCP server.