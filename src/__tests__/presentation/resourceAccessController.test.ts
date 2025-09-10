import { accessResource } from '../../presentation/resourceAccessController';
import { MCPErrorImpl, MCP_ERROR_CODES } from '../../domain/errors';

describe('ResourceAccessController', () => {
  describe('accessResource', () => {
    it('should throw RESOURCE_NOT_FOUND error for any resource (since no resources are defined)', async () => {
      await expect(accessResource('nonExistentResource'))
        .rejects.toThrow(MCPErrorImpl);

      try {
        await accessResource('nonExistentResource');
      } catch (error) {
        expect(error).toBeInstanceOf(MCPErrorImpl);
        const mcpError = error as MCPErrorImpl;
        expect(mcpError.code).toBe(MCP_ERROR_CODES.RESOURCE_NOT_FOUND);
        expect(mcpError.message).toBe("Resource 'nonExistentResource' not found");
      }
    });

    it('should throw RESOURCE_NOT_FOUND error with params', async () => {
      const params = { filter: 'test' };
      
      await expect(accessResource('testResource', params))
        .rejects.toThrow(MCPErrorImpl);

      try {
        await accessResource('testResource', params);
      } catch (error) {
        expect(error).toBeInstanceOf(MCPErrorImpl);
        const mcpError = error as MCPErrorImpl;
        expect(mcpError.code).toBe(MCP_ERROR_CODES.RESOURCE_NOT_FOUND);
        expect(mcpError.message).toBe("Resource 'testResource' not found");
      }
    });

    it('should handle empty resource name', async () => {
      await expect(accessResource(''))
        .rejects.toThrow(MCPErrorImpl);

      try {
        await accessResource('');
      } catch (error) {
        expect(error).toBeInstanceOf(MCPErrorImpl);
        const mcpError = error as MCPErrorImpl;
        expect(mcpError.code).toBe(MCP_ERROR_CODES.RESOURCE_NOT_FOUND);
        expect(mcpError.message).toBe("Resource '' not found");
      }
    });
  });
});