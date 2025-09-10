import { HttpCursorApiClient } from '../../infrastructure/cursorApiClient';
import { MCPErrorImpl, MCP_ERROR_CODES } from '../../domain/errors';

// Mock fetch
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

describe('HttpCursorApiClient', () => {
  let client: HttpCursorApiClient;
  const mockApiKey = 'test-api-key';

  beforeEach(() => {
    client = new HttpCursorApiClient(mockApiKey);
  });

  describe('constructor', () => {
    it('should create client with valid API key', () => {
      expect(() => new HttpCursorApiClient(mockApiKey)).not.toThrow();
    });

    it('should throw error when API key is missing', () => {
      expect(() => new HttpCursorApiClient('')).toThrow('API key is required');
      expect(() => new HttpCursorApiClient(undefined as any)).toThrow('API key is required');
    });
  });

  describe('launchAgent', () => {
    const mockInput = {
      prompt: { text: 'Create a test file' },
      source: { repository: 'https://github.com/test/repo', ref: 'main' }
    };

    it('should make POST request to launch agent', async () => {
      const mockResponse = { id: 'agent_123', status: 'CREATING' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await client.launchAgent(mockInput);

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.cursor.com/v0/agents',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${mockApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(mockInput),
        }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('listAgents', () => {
    it('should make GET request to list agents', async () => {
      const mockResponse = { agents: [], nextCursor: null };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await client.listAgents();

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.cursor.com/v0/agents',
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${mockApiKey}`,
            'Content-Type': 'application/json',
          },
          body: undefined,
        }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('error handling', () => {
    const testCases = [
      {
        status: 401,
        expectedCode: MCP_ERROR_CODES.AUTHENTICATION_FAILED,
        expectedMessage: 'Invalid API key or authentication failed',
      },
      {
        status: 429,
        expectedCode: MCP_ERROR_CODES.RATE_LIMITED,
        expectedMessage: 'Rate limit exceeded',
      },
      {
        status: 503,
        expectedCode: MCP_ERROR_CODES.SERVICE_UNAVAILABLE,
        expectedMessage: 'Cursor API service unavailable',
      },
      {
        status: 408,
        expectedCode: MCP_ERROR_CODES.TIMEOUT,
        expectedMessage: 'Request timeout',
      },
      {
        status: 500,
        expectedCode: MCP_ERROR_CODES.INTERNAL_ERROR,
        expectedMessage: 'Cursor API error: 500 Internal Server Error',
      },
    ];

    testCases.forEach(({ status, expectedCode, expectedMessage }) => {
      it(`should handle ${status} error correctly`, async () => {
        const errorText = 'API Error';
        const mockResponse = {
          ok: false,
          status,
          statusText: status === 500 ? 'Internal Server Error' : 'Error',
          text: jest.fn().mockResolvedValue(errorText),
        };
        mockFetch.mockResolvedValueOnce(mockResponse as any);

        try {
          await client.listAgents();
          fail('Expected an error to be thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(MCPErrorImpl);
          const mcpError = error as MCPErrorImpl;
          expect(mcpError.code).toBe(expectedCode);
          expect(mcpError.message).toBe(expectedMessage);
          expect(mcpError.details).toEqual({
            status,
            details: errorText
          });
        }
      });
    });
  });

  describe('addFollowup', () => {
    it('should make POST request to add followup', async () => {
      const agentId = 'agent_123';
      const input = { prompt: { text: 'Add more features' } };
      const mockResponse = { success: true };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await client.addFollowup(agentId, input);

      expect(mockFetch).toHaveBeenCalledWith(
        `https://api.cursor.com/v0/agents/${agentId}/followup`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${mockApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(input),
        }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getAgentConversation', () => {
    it('should make GET request to get agent conversation', async () => {
      const agentId = 'agent_123';
      const mockResponse = { id: agentId, messages: [] };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await client.getAgentConversation(agentId);

      expect(mockFetch).toHaveBeenCalledWith(
        `https://api.cursor.com/v0/agents/${agentId}/conversation`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${mockApiKey}`,
            'Content-Type': 'application/json',
          },
          body: undefined,
        }
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getAgentStatus', () => {
    it('should make GET request to get agent status', async () => {
      const agentId = 'agent_123';
      const mockResponse = { id: agentId, status: 'RUNNING' };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await client.getAgentStatus(agentId);

      expect(mockFetch).toHaveBeenCalledWith(
        `https://api.cursor.com/v0/agents/${agentId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${mockApiKey}`,
            'Content-Type': 'application/json',
          },
          body: undefined,
        }
      );
      expect(result).toEqual(mockResponse);
    });
  });
});