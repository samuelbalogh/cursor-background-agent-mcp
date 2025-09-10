import { CursorToolExecutionService } from '../../application/toolExecutionService';
import { CursorApiClient } from '../../infrastructure';
import { MCPErrorImpl, MCP_ERROR_CODES } from '../../domain/errors';

describe('CursorToolExecutionService', () => {
  let service: CursorToolExecutionService;
  let mockCursorClient: jest.Mocked<CursorApiClient>;

  beforeEach(() => {
    mockCursorClient = {
      launchAgent: jest.fn(),
      listAgents: jest.fn(),
      listModels: jest.fn(),
      addFollowup: jest.fn(),
      getAgentConversation: jest.fn(),
      getAgentStatus: jest.fn(),
      listRepositories: jest.fn(),
    };

    service = new CursorToolExecutionService(mockCursorClient);
  });

  describe('execute', () => {
    describe('launchAgent', () => {
      it('should call cursorClient.launchAgent with input', async () => {
        const input = {
          prompt: { text: 'Create a test file' },
          source: { repository: 'https://github.com/test/repo', ref: 'main' }
        };
        const mockResponse = { id: 'agent_123', status: 'CREATING' };

        mockCursorClient.launchAgent.mockResolvedValue(mockResponse);

        const result = await service.execute('launchAgent', input);

        expect(mockCursorClient.launchAgent).toHaveBeenCalledWith(input);
        expect(result).toEqual(mockResponse);
      });

      it('should throw INVALID_INPUT for invalid repository URL', async () => {
        const badInput = {
          prompt: { text: 'Create a test file' },
          source: { repository: 'owner/repo', ref: 'main' } // not a full https GitHub URL
        } as any;

        await expect(service.execute('launchAgent', badInput))
          .rejects.toBeInstanceOf(MCPErrorImpl);

        try {
          await service.execute('launchAgent', badInput);
        } catch (error) {
          const mcpError = error as MCPErrorImpl;
          expect(mcpError.code).toBe(MCP_ERROR_CODES.INVALID_INPUT);
          expect(mcpError.message).toEqual(expect.stringContaining('Invalid source.repository'));
        }
      });

      it('should throw INVALID_INPUT when ref is missing', async () => {
        const badInput = {
          prompt: { text: 'Create a test file' },
          source: { repository: 'https://github.com/test/repo' } // missing ref
        } as any;

        await expect(service.execute('launchAgent', badInput))
          .rejects.toBeInstanceOf(MCPErrorImpl);

        try {
          await service.execute('launchAgent', badInput);
        } catch (error) {
          const mcpError = error as MCPErrorImpl;
          expect(mcpError.code).toBe(MCP_ERROR_CODES.INVALID_INPUT);
          expect(mcpError.message).toEqual(expect.stringContaining('Missing source.ref'));
        }
      });
    });

    describe('listAgents', () => {
      it('should call cursorClient.listAgents', async () => {
        const mockResponse = { agents: [], nextCursor: null };
        mockCursorClient.listAgents.mockResolvedValue(mockResponse);

        const result = await service.execute('listAgents', {});

        expect(mockCursorClient.listAgents).toHaveBeenCalled();
        expect(result).toEqual(mockResponse);
      });
    });

    describe('listModels', () => {
      it('should call cursorClient.listModels', async () => {
        const mockResponse = { models: [{ name: 'gpt-4', recommended: true }] };
        mockCursorClient.listModels.mockResolvedValue(mockResponse);

        const result = await service.execute('listModels', {});

        expect(mockCursorClient.listModels).toHaveBeenCalled();
        expect(result).toEqual(mockResponse);
      });
    });

    describe('addFollowup', () => {
      it('should call cursorClient.addFollowup with agentId and prompt', async () => {
        const input = {
          agentId: 'agent_123',
          prompt: { text: 'Add more features' }
        };
        const mockResponse = { success: true };

        mockCursorClient.addFollowup.mockResolvedValue(mockResponse);

        const result = await service.execute('addFollowup', input);

        expect(mockCursorClient.addFollowup).toHaveBeenCalledWith(
          'agent_123',
          { prompt: { text: 'Add more features' } }
        );
        expect(result).toEqual(mockResponse);
      });
    });

    describe('getAgentConversation', () => {
      it('should call cursorClient.getAgentConversation with agentId', async () => {
        const input = { agentId: 'agent_123' };
        const mockResponse = { id: 'agent_123', messages: [] };

        mockCursorClient.getAgentConversation.mockResolvedValue(mockResponse);

        const result = await service.execute('getAgentConversation', input);

        expect(mockCursorClient.getAgentConversation).toHaveBeenCalledWith('agent_123');
        expect(result).toEqual(mockResponse);
      });
    });

    describe('getAgentStatus', () => {
      it('should call cursorClient.getAgentStatus with agentId', async () => {
        const input = { agentId: 'agent_123' };
        const mockResponse = { id: 'agent_123', status: 'RUNNING' };

        mockCursorClient.getAgentStatus.mockResolvedValue(mockResponse);

        const result = await service.execute('getAgentStatus', input);

        expect(mockCursorClient.getAgentStatus).toHaveBeenCalledWith('agent_123');
        expect(result).toEqual(mockResponse);
      });
    });

    describe('unknown tool', () => {
      it('should throw error for unknown tool', async () => {
        await expect(service.execute('unknownTool', {}))
          .rejects.toThrow('Unknown tool: unknownTool');
      });
    });

    describe('error propagation', () => {
      it('should propagate errors from cursor client', async () => {
        const error = new Error('API Error');
        mockCursorClient.listAgents.mockRejectedValue(error);

        await expect(service.execute('listAgents', {}))
          .rejects.toThrow('API Error');
      });
    });
  });
});