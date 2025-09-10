// Application layer: use cases, service interfaces, and input/output validation

// Example: Tool execution use case interface
export interface ToolExecutor {
  execute(tool: string, input: object): Promise<object>;
}

// Example: Resource access use case interface
export interface ResourceAccessor {
  access(resource: string, params?: object): Promise<object>;
}

// Input/output validation utilities will be implemented here.