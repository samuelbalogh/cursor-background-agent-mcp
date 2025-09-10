"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.manifest = void 0;
exports.manifest = {
    tools: [
        {
            name: "launchAgent",
            description: "Start a new background agent to work on a repository.",
            inputSchema: {
                type: "object",
                properties: {
                    prompt: {
                        type: "object",
                        properties: {
                            text: { type: "string" },
                            images: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        data: { type: "string" },
                                        dimension: {
                                            type: "object",
                                            properties: {
                                                width: { type: "number" },
                                                height: { type: "number" }
                                            },
                                            required: ["width", "height"]
                                        }
                                    },
                                    required: ["data", "dimension"]
                                }
                            }
                        },
                        required: ["text"]
                    },
                    source: {
                        type: "object",
                        properties: {
                            repository: { type: "string" },
                            ref: { type: "string" }
                        },
                        required: ["repository", "ref"]
                    }
                },
                required: ["prompt", "source"]
            },
            outputSchema: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    name: { type: "string" },
                    status: { type: "string" },
                    source: { type: "object" },
                    target: { type: "object" },
                    createdAt: { type: "string" }
                },
                required: ["id", "name", "status", "source", "target", "createdAt"]
            },
            exampleInput: {
                prompt: {
                    text: "Add a README.md file with installation instructions"
                },
                source: {
                    repository: "https://github.com/your-org/your-repo",
                    ref: "main"
                }
            },
            exampleOutput: {
                id: "bc_abc123",
                name: "Add README Documentation",
                status: "CREATING",
                source: { repository: "https://github.com/your-org/your-repo", ref: "main" },
                target: { branchName: "cursor/add-readme-1234", url: "https://cursor.com/agents?id=bc_abc123", autoCreatePr: false },
                createdAt: "2024-01-15T10:30:00Z"
            }
        },
        {
            name: "listAgents",
            description: "Retrieve a paginated list of all background agents for the authenticated user.",
            inputSchema: { type: "object", properties: {}, additionalProperties: false },
            outputSchema: {
                type: "object",
                properties: {
                    agents: { type: "array", items: { type: "object" } },
                    nextCursor: { type: "string" }
                },
                required: ["agents"]
            }
        },
        {
            name: "listModels",
            description: "Retrieve a list of recommended models for background agents.",
            inputSchema: { type: "object", properties: {}, additionalProperties: false },
            outputSchema: {
                type: "object",
                properties: {
                    models: { type: "array", items: { type: "object" } }
                },
                required: ["models"]
            }
        },
        {
            name: "addFollowup",
            description: "Send an additional instruction to a running background agent.",
            inputSchema: {
                type: "object",
                properties: {
                    agentId: { type: "string" },
                    prompt: {
                        type: "object",
                        properties: {
                            text: { type: "string" },
                            images: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        data: { type: "string" },
                                        dimension: {
                                            type: "object",
                                            properties: {
                                                width: { type: "number" },
                                                height: { type: "number" }
                                            },
                                            required: ["width", "height"]
                                        }
                                    },
                                    required: ["data", "dimension"]
                                }
                            }
                        },
                        required: ["text"]
                    }
                },
                required: ["agentId", "prompt"]
            },
            outputSchema: {
                type: "object",
                properties: {
                    success: { type: "boolean" }
                },
                required: ["success"]
            }
        },
        {
            name: "getAgentConversation",
            description: "Retrieve the conversation history of a background agent.",
            inputSchema: {
                type: "object",
                properties: {
                    agentId: { type: "string" }
                },
                required: ["agentId"]
            },
            outputSchema: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    messages: { type: "array", items: { type: "object" } }
                },
                required: ["id", "messages"]
            }
        },
        {
            name: "getAgentStatus",
            description: "Get the current status and results of a specific background agent.",
            inputSchema: {
                type: "object",
                properties: {
                    agentId: { type: "string" }
                },
                required: ["agentId"]
            },
            outputSchema: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    name: { type: "string" },
                    status: { type: "string" },
                    source: { type: "object" },
                    target: { type: "object" },
                    summary: { type: "string" },
                    createdAt: { type: "string" }
                },
                required: ["id", "name", "status", "source", "target", "createdAt"]
            }
        }
    ],
    resources: []
};
//# sourceMappingURL=manifest.js.map