import { ToolExecutor } from "./index";
import { CursorApiClient } from "../infrastructure";
import { MCPErrorImpl, MCP_ERROR_CODES } from "../domain";

export class CursorToolExecutionService implements ToolExecutor {
  constructor(private cursorClient: CursorApiClient) {}

  async execute(tool: string, input: object): Promise<object> {
    switch (tool) {
      case "launchAgent": {
        // Validate input early to provide clearer guidance to LLM agents
        const data = input as any;
        const repo = data?.source?.repository;
        const ref = data?.source?.ref;
        const repoPattern = /^https:\/\/github\.com\/[^/]+\/[^/]+$/;

        if (typeof repo !== "string" || !repoPattern.test(repo)) {
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.INVALID_INPUT,
            "Invalid source.repository. Use a full GitHub URL like https://github.com/owner/repo and ensure the Cursor GitHub App is installed on the repository.",
            { field: "source.repository", example: "https://github.com/owner/repo" }
          );
        }

        if (typeof ref !== "string" || ref.trim().length === 0) {
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.INVALID_INPUT,
            "Missing source.ref. Provide a branch or commit reference (e.g., 'main').",
            { field: "source.ref", example: "main" }
          );
        }

        return this.cursorClient.launchAgent(input);
      }
      
      case "listAgents":
        return this.cursorClient.listAgents();
      
      case "listModels":
        return this.cursorClient.listModels();
      
      case "addFollowup":
        const followupInput = input as { agentId: string; prompt: object };
        return this.cursorClient.addFollowup(followupInput.agentId, { prompt: followupInput.prompt });
      
      case "getAgentConversation":
        const conversationInput = input as { agentId: string };
        return this.cursorClient.getAgentConversation(conversationInput.agentId);
      
      case "getAgentStatus":
        const statusInput = input as { agentId: string };
        return this.cursorClient.getAgentStatus(statusInput.agentId);
      
      case "listRepositories":
        return this.cursorClient.listRepositories();

      default:
        throw new Error(`Unknown tool: ${tool}`);
    }
  }
}