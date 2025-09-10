import { CursorApiClient } from "./index";
import { MCPErrorImpl, MCP_ERROR_CODES } from "../domain";

export class HttpCursorApiClient implements CursorApiClient {
  private readonly apiKey: string;
  private readonly baseUrl: string = "https://api.cursor.com/v0";

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("API key is required");
    }
    this.apiKey = apiKey;
  }

  private async makeRequest(endpoint: string, method: string = "GET", body?: object): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      "Authorization": `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };

    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      
      // Map HTTP status codes to appropriate MCP errors
      switch (response.status) {
        case 401:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.AUTHENTICATION_FAILED,
            "Invalid API key or authentication failed",
            { status: response.status, details: errorText }
          );
        case 429:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.RATE_LIMITED,
            "Rate limit exceeded",
            { status: response.status, details: errorText }
          );
        case 503:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.SERVICE_UNAVAILABLE,
            "Cursor API service unavailable",
            { status: response.status, details: errorText }
          );
        case 408:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.TIMEOUT,
            "Request timeout",
            { status: response.status, details: errorText }
          );
        default:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.INTERNAL_ERROR,
            `Cursor API error: ${response.status} ${response.statusText}`,
            { status: response.status, details: errorText }
          );
      }
    }

    return response.json();
  }

  async launchAgent(input: object): Promise<object> {
    return this.makeRequest("/agents", "POST", input);
  }

  async listAgents(): Promise<object> {
    return this.makeRequest("/agents");
  }

  async listModels(): Promise<object> {
    return this.makeRequest("/agents/models");
  }

  async addFollowup(agentId: string, input: object): Promise<object> {
    return this.makeRequest(`/agents/${agentId}/followup`, "POST", input);
  }

  async getAgentConversation(agentId: string): Promise<object> {
    return this.makeRequest(`/agents/${agentId}/conversation`);
  }

  async getAgentStatus(agentId: string): Promise<object> {
    return this.makeRequest(`/agents/${agentId}`);
  }
}