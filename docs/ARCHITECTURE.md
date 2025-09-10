# Architecture Documentation

## Overview

The Cursor Background Agents MCP Server follows **Clean Architecture** principles, ensuring maintainability, testability, and extensibility. The architecture is designed to be modular with clear separation of concerns and dependency inversion.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer                       │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │   Manifest      │  │ Tool Invocation │  │   Resource   │ │
│  │   Controller    │  │   Controller    │  │  Controller  │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────┐
│                   Application Layer                         │
│  ┌─────────────────────────────┐  ┌─────────────────────────┐ │
│  │    Tool Execution Service   │  │     Input Validation    │ │
│  │  (CursorToolExecutionService)│  │    (JSON Schema/AJV)    │ │
│  └─────────────────────────────┘  └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────┐
│                   Infrastructure Layer                      │
│  ┌─────────────────────────────┐  ┌─────────────────────────┐ │
│  │    Cursor API Client        │  │     Error Handling      │ │
│  │  (HttpCursorApiClient)      │  │    (MCP Compliant)      │ │
│  └─────────────────────────────┘  └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────┐
│                      Domain Layer                           │
│  ┌─────────────────┐  ┌─────────────┐  ┌─────────────────┐  │
│  │   MCP Manifest  │  │   Types &   │  │ Error Definitions│  │
│  │   Definition    │  │ Interfaces  │  │  (MCP Standard) │  │
│  └─────────────────┘  └─────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Layer Responsibilities

### Domain Layer (`src/domain/`)

**Purpose**: Contains the core business logic and domain models with no external dependencies.

**Components**:
- **Types & Interfaces**: Core MCP types (`MCPManifest`, `ToolSchema`, `ResourceSchema`)
- **Manifest Definition**: Tool and resource specifications for Cursor Background Agents API
- **Error Definitions**: MCP-compliant error codes and structures

**Key Files**:
- `index.ts` - Core type definitions
- `manifest.ts` - Tool/resource manifest definitions
- `errors.ts` - MCP error handling types and utilities

**Principles**:
- Pure TypeScript with no external dependencies
- Immutable data structures
- Business rule validation

### Application Layer (`src/application/`)

**Purpose**: Orchestrates business logic and defines service contracts.

**Components**:
- **Use Case Interfaces**: Abstract contracts for tool execution
- **Service Implementations**: Concrete implementations of business logic
- **Input Validation**: JSON Schema validation using AJV

**Key Files**:
- `index.ts` - Service interfaces and contracts
- `toolExecutionService.ts` - Tool execution orchestration

**Principles**:
- Dependency Injection via interfaces
- Single Responsibility Principle
- Input validation and sanitization

### Infrastructure Layer (`src/infrastructure/`)

**Purpose**: Implements external integrations and technical concerns.

**Components**:
- **HTTP Client**: Cursor API integration
- **Error Mapping**: Convert external errors to MCP format
- **Configuration**: Environment variable handling

**Key Files**:
- `index.ts` - Infrastructure interfaces
- `cursorApiClient.ts` - HTTP client implementation

**Principles**:
- Implements application layer interfaces
- Handles external API communication
- Error translation and mapping

### Presentation Layer (`src/presentation/`)

**Purpose**: Handles HTTP requests/responses and protocol concerns.

**Components**:
- **Controllers**: HTTP endpoint handlers
- **Request Validation**: Basic request structure validation
- **Response Formatting**: MCP-compliant response formatting

**Key Files**:
- `manifestController.ts` - GET /manifest endpoint
- `toolInvocationController.ts` - POST /tool-invoke endpoint
- `resourceAccessController.ts` - POST /resource endpoint

**Principles**:
- Thin controllers with minimal logic
- MCP protocol compliance
- Clear request/response handling

## Dependency Flow

```
Presentation ──→ Application ──→ Infrastructure
     │                            │
     │                            │
     └─────────── Domain ─────────┘
```

**Key Principles**:
- **Dependency Inversion**: Higher layers depend on abstractions, not concretions
- **Unidirectional Flow**: Dependencies only point inward toward the domain
- **Interface Segregation**: Small, focused interfaces rather than large ones

## Design Patterns Used

### 1. Dependency Injection
```typescript
// Application layer defines interface
interface ToolExecutor {
  execute(tool: string, input: object): Promise<object>;
}

// Infrastructure implements interface
class CursorToolExecutionService implements ToolExecutor {
  constructor(private cursorClient: CursorApiClient) {}
  // ...
}

// Presentation layer uses injected dependency
setToolExecutor(toolExecutionService);
```

### 2. Strategy Pattern
Different tool execution strategies can be implemented by creating new classes that implement `ToolExecutor`.

### 3. Factory Pattern
Error creation and HTTP client instantiation follow factory patterns for consistency.

### 4. Repository Pattern
The Cursor API client acts as a repository for external agent data.

## Error Handling Strategy

### MCP Error Compliance
```typescript
interface MCPError {
  code: string;
  message: string;
  details?: any;
}
```

### Error Mapping Flow
1. **External API Error** → Infrastructure layer catches
2. **Transform to MCP Error** → Map HTTP status to MCP error code  
3. **Propagate Up** → Application layer receives MCP error
4. **Format Response** → Presentation layer formats for HTTP response

### Error Types
- **Domain Errors**: Business logic violations
- **Application Errors**: Use case failures (validation, service unavailable)
- **Infrastructure Errors**: External service failures, network issues
- **Presentation Errors**: Request format issues

## Testing Strategy

### Test Pyramid
```
                    ┌─────────┐
                    │   E2E   │  (Few, but comprehensive)
                    └─────────┘
                ┌─────────────────┐
                │  Integration    │  (Some, focused on boundaries)
                └─────────────────┘
        ┌─────────────────────────────┐
        │        Unit Tests           │  (Many, fast, isolated)
        └─────────────────────────────┘
```

### Test Categories

1. **Unit Tests**: Each layer tested in isolation with mocks
   - Domain logic validation
   - Controller request/response handling
   - Service orchestration logic
   - API client HTTP interactions

2. **Integration Tests**: Cross-layer functionality
   - Full request flow (presentation → application → infrastructure)
   - Error propagation across layers
   - Schema validation end-to-end

3. **Contract Tests**: External API compliance
   - Cursor API request/response format
   - MCP protocol compliance

## Configuration Management

### Environment Variables
- `CURSOR_API_KEY`: Required for API authentication
- `PORT`: Server port (default: 3000)

### Configuration Strategy
- Environment-based configuration
- Validation at startup
- Fail-fast approach for missing required config

## Security Considerations

### API Key Management
- Environment variable only (never hardcoded)
- Validation at startup
- Secure transmission to external APIs

### Input Validation
- JSON Schema validation for all inputs
- Type checking at compile time
- Runtime validation in presentation layer

### Error Information
- No sensitive information in error responses
- Structured error codes without exposing internals
- Appropriate HTTP status codes

## Performance Considerations

### Efficiency
- Single HTTP client instance (connection pooling)
- Async/await throughout the stack
- Minimal memory allocations

### Scalability
- Stateless server design
- No shared mutable state
- Horizontal scaling friendly

### Monitoring
- Structured error responses for monitoring
- Clear separation of concerns for debugging
- Comprehensive test coverage for reliability

## Extension Points

### Adding New Tools
1. Update domain manifest
2. Add execution logic to application service
3. Implement API client methods if needed
4. Add comprehensive tests

### Adding Resources
1. Define resource schema in domain
2. Create resource access logic in application layer
3. Update resource controller
4. Add validation and tests

### Supporting New Protocols
1. Create new presentation layer adapters
2. Maintain same application/domain interfaces
3. Add protocol-specific error handling

## Deployment Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Load Balancer │────│   MCP Server    │────│   Cursor API    │
│                 │    │   Instance 1    │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │              ┌─────────────────┐
         │              │   MCP Server    │
         └──────────────│   Instance 2    │
                        └─────────────────┘
```

### Deployment Considerations
- **Stateless Design**: Can run multiple instances
- **Health Checks**: Ready for container orchestration
- **Environment Configuration**: 12-factor app principles
- **Graceful Shutdown**: Proper cleanup of resources

This architecture ensures the MCP server is maintainable, testable, and ready for production deployment while following industry best practices.