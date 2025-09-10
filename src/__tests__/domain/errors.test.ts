import {
  MCPErrorImpl,
  MCP_ERROR_CODES,
  createMCPErrorResponse,
  getHttpStatusForMCPError,
} from '../../domain/errors';

describe('MCP Error Handling', () => {
  describe('MCPErrorImpl', () => {
    it('should create an error with code, message, and details', () => {
      const error = new MCPErrorImpl(
        MCP_ERROR_CODES.TOOL_NOT_FOUND,
        'Tool not found',
        { toolName: 'testTool' }
      );

      expect(error.code).toBe(MCP_ERROR_CODES.TOOL_NOT_FOUND);
      expect(error.message).toBe('Tool not found');
      expect(error.details).toEqual({ toolName: 'testTool' });
      expect(error.name).toBe('MCPError');
    });

    it('should create an error without details', () => {
      const error = new MCPErrorImpl(
        MCP_ERROR_CODES.SERVICE_UNAVAILABLE,
        'Service is unavailable'
      );

      expect(error.code).toBe(MCP_ERROR_CODES.SERVICE_UNAVAILABLE);
      expect(error.message).toBe('Service is unavailable');
      expect(error.details).toBeUndefined();
    });
  });

  describe('createMCPErrorResponse', () => {
    it('should create MCP error response from MCPErrorImpl', () => {
      const error = new MCPErrorImpl(
        MCP_ERROR_CODES.INVALID_INPUT,
        'Invalid input provided',
        { field: 'name' }
      );

      const response = createMCPErrorResponse(error);

      expect(response).toEqual({
        error: {
          code: MCP_ERROR_CODES.INVALID_INPUT,
          message: 'Invalid input provided',
          details: { field: 'name' }
        }
      });
    });

    it('should create MCP error response from generic Error', () => {
      const error = new Error('Something went wrong');
      const response = createMCPErrorResponse(error);

      expect(response).toEqual({
        error: {
          code: MCP_ERROR_CODES.INTERNAL_ERROR,
          message: 'Something went wrong'
        }
      });
    });

    it('should handle error without message', () => {
      const error = new Error();
      const response = createMCPErrorResponse(error);

      expect(response).toEqual({
        error: {
          code: MCP_ERROR_CODES.INTERNAL_ERROR,
          message: 'An unexpected error occurred'
        }
      });
    });
  });

  describe('getHttpStatusForMCPError', () => {
    const testCases = [
      { code: MCP_ERROR_CODES.TOOL_NOT_FOUND, expected: 404 },
      { code: MCP_ERROR_CODES.RESOURCE_NOT_FOUND, expected: 404 },
      { code: MCP_ERROR_CODES.INVALID_INPUT, expected: 400 },
      { code: MCP_ERROR_CODES.INVALID_OUTPUT, expected: 400 },
      { code: MCP_ERROR_CODES.AUTHENTICATION_FAILED, expected: 401 },
      { code: MCP_ERROR_CODES.RATE_LIMITED, expected: 429 },
      { code: MCP_ERROR_CODES.SERVICE_UNAVAILABLE, expected: 503 },
      { code: MCP_ERROR_CODES.TIMEOUT, expected: 408 },
      { code: MCP_ERROR_CODES.INTERNAL_ERROR, expected: 500 },
    ];

    testCases.forEach(({ code, expected }) => {
      it(`should return ${expected} for ${code}`, () => {
        const error = new MCPErrorImpl(code, 'Test error');
        const status = getHttpStatusForMCPError(error);
        expect(status).toBe(expected);
      });
    });

    it('should return 500 for generic errors', () => {
      const error = new Error('Generic error');
      const status = getHttpStatusForMCPError(error);
      expect(status).toBe(500);
    });

    it('should return 500 for unknown MCP error codes', () => {
      const error = new MCPErrorImpl('UNKNOWN_CODE', 'Unknown error');
      const status = getHttpStatusForMCPError(error);
      expect(status).toBe(500);
    });
  });
});