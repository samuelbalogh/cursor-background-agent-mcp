// Presentation layer: protocol handlers, controllers, and entrypoints

// Example: Manifest endpoint/controller interface
export interface ManifestController {
  getManifest(): Promise<object>;
}

// Example: Tool invocation controller interface
export interface ToolInvocationController {
  invokeTool(tool: string, input: object): Promise<object>;
}

// Example: Resource access controller interface
export interface ResourceAccessController {
  accessResource(resource: string, params?: object): Promise<object>;
}

// HTTP/STDIO/SSE handlers will be implemented here.