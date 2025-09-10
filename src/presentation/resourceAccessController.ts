import { manifest } from "../domain/manifest";
import { MCPErrorImpl, MCP_ERROR_CODES } from "../domain";

/**
 * Validates and accesses the specified resource.
 * @param resourceName The name of the resource to access.
 * @param params Optional parameters for the resource.
 * @returns The resource's output or throws an MCPError.
 */
export async function accessResource(resourceName: string, params?: object): Promise<object> {
  const resource = manifest.resources.find(r => r.name === resourceName);
  if (!resource) {
    throw new MCPErrorImpl(
      MCP_ERROR_CODES.RESOURCE_NOT_FOUND,
      `Resource '${resourceName}' not found`
    );
  }

  // TODO: Implement resource access logic if resources are added
  return {
    message: `Resource '${resourceName}' accessed successfully (stub)`,
    params
  };
}