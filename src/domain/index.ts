// Domain layer: core types, interfaces, and business logic for MCP server

export interface ToolSchema {
  name: string;
  description: string;
  inputSchema: object;
  outputSchema: object;
  exampleInput?: object;
  exampleOutput?: object;
}

export interface ResourceSchema {
  name: string;
  description: string;
  outputSchema: object;
  exampleOutput?: object;
}

export interface MCPManifest {
  tools: ToolSchema[];
  resources: ResourceSchema[];
}

export interface ToolInvocationRequest {
  tool: string;
  input: object;
}

export interface ToolInvocationResponse {
  output: object;
}

export interface ResourceAccessRequest {
  resource: string;
  params?: object;
}

export interface ResourceAccessResponse {
  output: object;
}

// Re-export error types from errors module
export * from './errors';