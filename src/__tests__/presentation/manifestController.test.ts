import { getManifest } from '../../presentation/manifestController';
import { manifest } from '../../domain/manifest';
import { MCPManifest } from '../../domain';

describe('ManifestController', () => {
  describe('getManifest', () => {
    it('should return the manifest object', async () => {
      const result = await getManifest();
      expect(result).toEqual(manifest);
    });

    it('should return manifest with correct structure', async () => {
      const result = await getManifest() as MCPManifest;
      
      expect(result).toHaveProperty('tools');
      expect(result).toHaveProperty('resources');
      expect(Array.isArray(result.tools)).toBe(true);
      expect(Array.isArray(result.resources)).toBe(true);
    });

    it('should return manifest with expected tools', async () => {
      const result = await getManifest() as MCPManifest;
      
      const expectedToolNames = [
        'launchAgent',
        'listAgents',
        'listModels',
        'addFollowup',
        'getAgentConversation',
        'getAgentStatus'
      ];

      const actualToolNames = result.tools.map(tool => tool.name);
      expect(actualToolNames).toEqual(expect.arrayContaining(expectedToolNames));
    });

    it('should return tools with required properties', async () => {
      const result = await getManifest() as MCPManifest;
      
      result.tools.forEach(tool => {
        expect(tool).toHaveProperty('name');
        expect(tool).toHaveProperty('description');
        expect(tool).toHaveProperty('inputSchema');
        expect(tool).toHaveProperty('outputSchema');
        expect(typeof tool.name).toBe('string');
        expect(typeof tool.description).toBe('string');
        expect(typeof tool.inputSchema).toBe('object');
        expect(typeof tool.outputSchema).toBe('object');
      });
    });

    it('should return empty resources array', async () => {
      const result = await getManifest() as MCPManifest;
      expect(result.resources).toEqual([]);
    });
  });
});