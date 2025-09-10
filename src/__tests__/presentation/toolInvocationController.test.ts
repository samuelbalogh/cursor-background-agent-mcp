import { invokeTool, setToolExecutor } from '../../presentation/toolInvocationController';
import { ToolExecutor } from '../../application';
import { MCPErrorImpl, MCP_ERROR_CODES } from '../../domain/errors';

describe('ToolInvocationController', () => {
  let mockToolExecutor: jest.Mocked<ToolExecutor>;

  beforeEach(() => {
    mockToolExecutor = {
      execute: jest.fn(),
    };
    setToolExecutor(mockToolExecutor);
  });

  describe('invokeTool', () => {
    const validInput = {
      prompt: { text: 'Create a test file' },
      source: { repository: 'https://github.com/test/repo', ref: 'main' }
    };

    it('should successfully invoke a valid tool with valid input', async () => {
      const mockResponse = { id: 'agent_123', status: 'CREATING' };
      mockToolExecutor.execute.mockResolvedValue(mockResponse);

      const result = await invokeTool('launchAgent', validInput);

      expect(mockToolExecutor.execute).toHaveBeenCalledWith('launchAgent', validInput);
      expect(result).toEqual(mockResponse);
    });

    it('should throw TOOL_NOT_FOUND error for non-existent tool', async () => {
      await expect(invokeTool('nonExistentTool', {}))
        .rejects.toThrow(MCPErrorImpl);

      try {
        await invokeTool('nonExistentTool', {});
      } catch (error) {
        expect(error).toBeInstanceOf(MCPErrorImpl);
        const mcpError = error as MCPErrorImpl;
        expect(mcpError.code).toBe(MCP_ERROR_CODES.TOOL_NOT_FOUND);
        expect(mcpError.message).toBe("Tool 'nonExistentTool' not found");
      }
    });

    it('should throw SERVICE_UNAVAILABLE error when tool executor not set', async () => {
      setToolExecutor(null as any);

      await expect(invokeTool('launchAgent', validInput))
        .rejects.toThrow(MCPErrorImpl);

      try {
        await invokeTool('launchAgent', validInput);
      } catch (error) {
        expect(error).toBeInstanceOf(MCPErrorImpl);
        const mcpError = error as MCPErrorImpl;
        expect(mcpError.code).toBe(MCP_ERROR_CODES.SERVICE_UNAVAILABLE);
        expect(mcpError.message).toBe('Tool executor not initialized');
      }
    });

    describe('input validation', () => {
      it('should throw INVALID_INPUT error for missing required fields', async () => {
        const invalidInput = { prompt: { text: 'test' } }; // missing source

        await expect(invokeTool('launchAgent', invalidInput))
          .rejects.toThrow(MCPErrorImpl);

        try {
          await invokeTool('launchAgent', invalidInput);
        } catch (error) {
          expect(error).toBeInstanceOf(MCPErrorImpl);
          const mcpError = error as MCPErrorImpl;
          expect(mcpError.code).toBe(MCP_ERROR_CODES.INVALID_INPUT);
          expect(mcpError.message).toBe('Input validation failed');
          expect(mcpError.details).toBeDefined();
        }
      });

      it('should throw INVALID_INPUT error for wrong data types', async () => {
        const invalidInput = {
          prompt: 'not an object', // should be object
          source: { repository: 'https://github.com/test/repo', ref: 'main' }
        };

        await expect(invokeTool('launchAgent', invalidInput))
          .rejects.toThrow(MCPErrorImpl);

        try {
          await invokeTool('launchAgent', invalidInput);
        } catch (error) {
          expect(error).toBeInstanceOf(MCPErrorImpl);
          const mcpError = error as MCPErrorImpl;
          expect(mcpError.code).toBe(MCP_ERROR_CODES.INVALID_INPUT);
        }
      });

      it('should validate tools with no required input (listAgents)', async () => {
        const mockResponse = { agents: [] };
        mockToolExecutor.execute.mockResolvedValue(mockResponse);

        const result = await invokeTool('listAgents', {});

        expect(mockToolExecutor.execute).toHaveBeenCalledWith('listAgents', {});
        expect(result).toEqual(mockResponse);
      });

      it('should validate addFollowup input correctly', async () => {
        const validFollowupInput = {
          agentId: 'agent_123',
          prompt: { text: 'Add more features' }
        };
        const mockResponse = { success: true };
        mockToolExecutor.execute.mockResolvedValue(mockResponse);

        const result = await invokeTool('addFollowup', validFollowupInput);

        expect(mockToolExecutor.execute).toHaveBeenCalledWith('addFollowup', validFollowupInput);
        expect(result).toEqual(mockResponse);
      });

      it('should throw INVALID_INPUT for addFollowup without agentId', async () => {
        const invalidInput = { prompt: { text: 'test' } }; // missing agentId

        await expect(invokeTool('addFollowup', invalidInput))
          .rejects.toThrow(MCPErrorImpl);
      });
    });

    it('should propagate errors from tool executor', async () => {
      const executorError = new Error('Execution failed');
      mockToolExecutor.execute.mockRejectedValue(executorError);

      await expect(invokeTool('launchAgent', validInput))
        .rejects.toThrow('Execution failed');
    });
  });

  describe('setToolExecutor', () => {
    it('should set the tool executor', () => {
      const newExecutor: ToolExecutor = { execute: jest.fn() };
      
      expect(() => setToolExecutor(newExecutor)).not.toThrow();
      // Verify it was set by calling invokeTool (should not throw SERVICE_UNAVAILABLE)
      expect(invokeTool('nonExistentTool', {}))
        .rejects.toThrow(MCPErrorImpl); // Different error, meaning executor is set
    });
  });
});