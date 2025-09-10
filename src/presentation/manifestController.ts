import { manifest } from "../domain/manifest";

/**
 * Returns the MCP manifest describing available tools and resources.
 * This can be used as the handler for the /manifest endpoint.
 */
export async function getManifest(): Promise<object> {
  // In a real implementation, this could be dynamic or extensible.
  return manifest;
}