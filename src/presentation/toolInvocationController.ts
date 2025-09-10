import { manifest } from "../domain/manifest";
import Ajv from "ajv";
import { MCPErrorImpl, MCP_ERROR_CODES } from "../domain";
import { ToolExecutor } from "../application";

const ajv = new Ajv();

// Global tool executor instance (will be injected by the main server)
let toolExecutor: ToolExecutor;

/**
 * Sets the tool executor instance for dependency injection.
 */
export function setToolExecutor(executor: ToolExecutor): void {
  toolExecutor = executor;
}

/**
 * Validates input and invokes the specified tool.
 * @param toolName The name of the tool to invoke.
 * @param input The input object for the tool.
 * @returns The tool's output or throws an MCPError.
 */
export async function invokeTool(toolName: string, input: object): Promise<object> {
  if (!toolExecutor) {
    throw new MCPErrorImpl(
      MCP_ERROR_CODES.SERVICE_UNAVAILABLE,
      "Tool executor not initialized"
    );
  }

  const tool = manifest.tools.find(t => t.name === toolName);
  if (!tool) {
    throw new MCPErrorImpl(
      MCP_ERROR_CODES.TOOL_NOT_FOUND,
      `Tool '${toolName}' not found`
    );
  }

  const validate = ajv.compile(tool.inputSchema);
  const valid = validate(input);

  if (!valid) {
    throw new MCPErrorImpl(
      MCP_ERROR_CODES.INVALID_INPUT,
      "Input validation failed",
      validate.errors
    );
  }

  // Call the actual tool implementation via the injected service
  return await toolExecutor.execute(toolName, input);
}