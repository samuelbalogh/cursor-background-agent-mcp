import { ToolExecutor } from "./index";
import { CursorApiClient } from "../infrastructure";

export class CursorToolExecutionService implements ToolExecutor {
  constructor(private cursorClient: CursorApiClient) {}

  async execute(tool: string, input: object): Promise<object> {
    switch (tool) {
      case "launchAgent":
        return this.cursorClient.launchAgent(input);
      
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
      
      default:
        throw new Error(`Unknown tool: ${tool}`);
    }
  }
}