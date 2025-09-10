"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpCursorApiClient = void 0;
const domain_1 = require("../domain");
class HttpCursorApiClient {
    constructor(apiKey) {
        this.baseUrl = "https://api.cursor.com/v0";
        if (!apiKey) {
            throw new Error("API key is required");
        }
        this.apiKey = apiKey;
    }
    async makeRequest(endpoint, method = "GET", body) {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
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
            switch (response.status) {
                case 401:
                    throw new domain_1.MCPErrorImpl(domain_1.MCP_ERROR_CODES.AUTHENTICATION_FAILED, "Invalid API key or authentication failed", { status: response.status, details: errorText });
                case 429:
                    throw new domain_1.MCPErrorImpl(domain_1.MCP_ERROR_CODES.RATE_LIMITED, "Rate limit exceeded", { status: response.status, details: errorText });
                case 503:
                    throw new domain_1.MCPErrorImpl(domain_1.MCP_ERROR_CODES.SERVICE_UNAVAILABLE, "Cursor API service unavailable", { status: response.status, details: errorText });
                case 408:
                    throw new domain_1.MCPErrorImpl(domain_1.MCP_ERROR_CODES.TIMEOUT, "Request timeout", { status: response.status, details: errorText });
                default:
                    throw new domain_1.MCPErrorImpl(domain_1.MCP_ERROR_CODES.INTERNAL_ERROR, `Cursor API error: ${response.status} ${response.statusText}`, { status: response.status, details: errorText });
            }
        }
        return response.json();
    }
    async launchAgent(input) {
        return this.makeRequest("/agents", "POST", input);
    }
    async listAgents() {
        return this.makeRequest("/agents");
    }
    async listModels() {
        return this.makeRequest("/agents/models");
    }
    async addFollowup(agentId, input) {
        return this.makeRequest(`/agents/${agentId}/followup`, "POST", input);
    }
    async getAgentConversation(agentId) {
        return this.makeRequest(`/agents/${agentId}/conversation`);
    }
    async getAgentStatus(agentId) {
        return this.makeRequest(`/agents/${agentId}`);
    }
}
exports.HttpCursorApiClient = HttpCursorApiClient;
//# sourceMappingURL=cursorApiClient.js.map