// MCP-compliant error types and handling

export interface MCPError extends Error {
  code: string;
  message: string;
  details?: any;
}

export class MCPErrorImpl extends Error implements MCPError {
  constructor(
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'MCPError';
  }
}

// Standard MCP error codes
export const MCP_ERROR_CODES = {
  // Tool/Resource errors
  TOOL_NOT_FOUND: 'TOOL_NOT_FOUND',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  INVALID_INPUT: 'INVALID_INPUT',
  INVALID_OUTPUT: 'INVALID_OUTPUT',
  
  // Service errors
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  AUTHENTICATION_FAILED: 'AUTHENTICATION_FAILED',
  RATE_LIMITED: 'RATE_LIMITED',
  
  // Server errors
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  TIMEOUT: 'TIMEOUT',
} as const;

/**
 * Creates an MCP-compliant error response object
 */
export function createMCPErrorResponse(error: MCPError | Error): object {
  if (error instanceof MCPErrorImpl || (error as any).code) {
    const mcpError = error as MCPError;
    return {
      error: {
        code: mcpError.code,
        message: mcpError.message,
        ...(mcpError.details && { details: mcpError.details })
      }
    };
  }
  
  // Fallback for generic errors
  return {
    error: {
      code: MCP_ERROR_CODES.INTERNAL_ERROR,
      message: error.message || 'An unexpected error occurred'
    }
  };
}

/**
 * Maps HTTP status codes to appropriate MCP error responses
 */
export function getHttpStatusForMCPError(error: MCPError | Error): number {
  if (!(error instanceof MCPErrorImpl) && !(error as any).code) {
    return 500; // Internal server error
  }
  
  const mcpError = error as MCPError;
  switch (mcpError.code) {
    case MCP_ERROR_CODES.TOOL_NOT_FOUND:
    case MCP_ERROR_CODES.RESOURCE_NOT_FOUND:
      return 404;
    
    case MCP_ERROR_CODES.INVALID_INPUT:
    case MCP_ERROR_CODES.INVALID_OUTPUT:
      return 400;
    
    case MCP_ERROR_CODES.AUTHENTICATION_FAILED:
      return 401;
    
    case MCP_ERROR_CODES.RATE_LIMITED:
      return 429;
    
    case MCP_ERROR_CODES.SERVICE_UNAVAILABLE:
      return 503;
    
    case MCP_ERROR_CODES.TIMEOUT:
      return 408;
    
    default:
      return 500;
  }
}