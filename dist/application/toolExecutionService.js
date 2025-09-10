"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CursorToolExecutionService = void 0;
class CursorToolExecutionService {
    constructor(cursorClient) {
        this.cursorClient = cursorClient;
    }
    async execute(tool, input) {
        switch (tool) {
            case "launchAgent":
                return this.cursorClient.launchAgent(input);
            case "listAgents":
                return this.cursorClient.listAgents();
            case "listModels":
                return this.cursorClient.listModels();
            case "addFollowup":
                const followupInput = input;
                return this.cursorClient.addFollowup(followupInput.agentId, { prompt: followupInput.prompt });
            case "getAgentConversation":
                const conversationInput = input;
                return this.cursorClient.getAgentConversation(conversationInput.agentId);
            case "getAgentStatus":
                const statusInput = input;
                return this.cursorClient.getAgentStatus(statusInput.agentId);
            default:
                throw new Error(`Unknown tool: ${tool}`);
        }
    }
}
exports.CursorToolExecutionService = CursorToolExecutionService;
//# sourceMappingURL=toolExecutionService.js.map