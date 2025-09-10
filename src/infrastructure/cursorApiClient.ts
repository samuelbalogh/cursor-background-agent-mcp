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

      // Attempt to parse error body for more helpful details
      let parsed: any = undefined;
      try {
        parsed = JSON.parse(errorText);
      } catch {
        // non-JSON error body
      }
      const details = parsed ?? errorText;

      // Map HTTP status codes to appropriate MCP errors with guidance
      switch (response.status) {
        case 401:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.AUTHENTICATION_FAILED,
            "Invalid API key or authentication failed. Ensure CURSOR_API_KEY is set and valid.",
            { status: response.status, details, endpoint }
          );
        case 404: {
          // Provide richer guidance for common confusion points
          let message = "Resource not found.";
          if (endpoint === "/models" || endpoint.includes("/models")) {
            message = "Models endpoint not available or authentication failed. Verify CURSOR_API_KEY and account access.";
          } else if (endpoint.startsWith("/agents")) {
            message = "Requested resource not found. If launching an agent, verify repository URL format (https://github.com/owner/repo) and that the Cursor GitHub App is installed on the repository.";
          }
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.RESOURCE_NOT_FOUND,
            message,
            { status: response.status, details, endpoint }
          );
        }
        case 429:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.RATE_LIMITED,
            "Rate limit exceeded",
            { status: response.status, details, endpoint }
          );
        case 503:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.SERVICE_UNAVAILABLE,
            "Cursor API service unavailable",
            { status: response.status, details, endpoint }
          );
        case 408:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.TIMEOUT,
            "Request timeout",
            { status: response.status, details, endpoint }
          );
        default:
          throw new MCPErrorImpl(
            MCP_ERROR_CODES.INTERNAL_ERROR,
            `Cursor API error: ${response.status} ${response.statusText}`,
            { status: response.status, details, endpoint }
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
    return this.makeRequest("/models");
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
  /**
   * List GitHub repositories accessible to the authenticated user.
   * This endpoint is rate-limited: 1/minute, 30/hour per user.
   * May take tens of seconds to respond for users with many repos.
   * Returns: { repositories: [...] }
   * Throws gracefully on rate limit or unavailability.
   */
  async listRepositories(): Promise<object> {
    try {
      // No body for GET
      return await this.makeRequest("/repositories");
    } catch (error: any) {
      // Handle rate limit and slow response gracefully
      if (error?.code === "RATE_LIMITED" || error?.message?.includes("rate limit")) {
        return { error: "Rate limit exceeded. Please try again later." };
      }
      if (error?.message?.includes("timeout") || error?.message?.includes("unavailable")) {
        return { error: "Repository information is temporarily unavailable. Please try again later." };
      }
      // Re-throw other errors
      throw error;
    }
  }
}