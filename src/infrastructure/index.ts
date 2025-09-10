// Infrastructure layer: external API clients, adapters, and integrations

// Example: Cursor API client interface
export interface CursorApiClient {
  launchAgent(input: object): Promise<object>;
  listAgents(): Promise<object>;
  listModels(): Promise<object>;
  addFollowup(agentId: string, input: object): Promise<object>;
  getAgentConversation(agentId: string): Promise<object>;
  getAgentStatus(agentId: string): Promise<object>;
  listRepositories(): Promise<object>;
}

// Implementations will be provided here.