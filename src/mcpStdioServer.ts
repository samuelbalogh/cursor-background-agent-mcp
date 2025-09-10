#!/usr/bin/env node

/**
 * MCP STDIO Server for Cursor Background Agents
 *
 * This server implements the Model Context Protocol over STDIO
 * for integration with VS Code and other MCP clients.
 */

import { stdin, stdout, stderr } from 'process';
import { createReadStream, createWriteStream } from 'fs';
import { HttpCursorApiClient } from './infrastructure/cursorApiClient';
import { CursorToolExecutionService } from './application/toolExecutionService';
import { setToolExecutor } from './presentation/toolInvocationController';
import { getManifest } from './presentation/manifestController';
import { invokeTool } from './presentation/toolInvocationController';
import { accessResource } from './presentation/resourceAccessController';
import { createMCPErrorResponse, getHttpStatusForMCPError, MCPErrorImpl } from './domain/errors';
import { MCPManifest } from './domain';

interface MCPRequest {
  jsonrpc: '2.0';
  id?: number | string;
  method: string;
  params?: any;
}

interface MCPResponse {
  jsonrpc: '2.0';
  id?: number | string;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

interface MCPNotification {
  jsonrpc: '2.0';
  method: string;
  params?: any;
}

class MCPStdioServer {
  private initialized = false;
  
  constructor() {
    this.setupDependencies();
    this.setupStdio();
  }

  private setupDependencies() {
    const apiKey = process.env.CURSOR_API_KEY;
    if (!apiKey) {
      this.writeError('CURSOR_API_KEY environment variable is required');
      process.exit(1);
    }

    const cursorClient = new HttpCursorApiClient(apiKey);
    const toolExecutionService = new CursorToolExecutionService(cursorClient);
    setToolExecutor(toolExecutionService);
  }

  private setupStdio() {
    let buffer = '';
    
    stdin.setEncoding('utf8');
    stdin.on('data', (chunk: string) => {
      buffer += chunk;
      const messages = buffer.split('\n');
      buffer = messages.pop() || '';
      
      messages.forEach(message => {
        if (message.trim()) {
          this.handleMessage(message.trim());
        }
      });
    });

    stdin.on('end', () => {
      process.exit(0);
    });

    process.on('SIGTERM', () => {
      process.exit(0);
    });

    process.on('SIGINT', () => {
      process.exit(0);
    });
  }

  private async handleMessage(message: string) {
    try {
      const request: MCPRequest = JSON.parse(message);
      
      if (!request.jsonrpc || request.jsonrpc !== '2.0') {
        this.sendError(request.id, -32600, 'Invalid Request', 'Invalid JSON-RPC version');
        return;
      }

      await this.processRequest(request);
    } catch (error) {
      this.sendError(undefined, -32700, 'Parse error', 'Invalid JSON');
    }
  }

  private async processRequest(request: MCPRequest) {
    try {
      switch (request.method) {
        case 'initialize':
          await this.handleInitialize(request);
          break;

        case 'initialized':
          this.handleInitialized(request);
          break;

        case 'tools/list':
          await this.handleToolsList(request);
          break;

        case 'tools/call':
          await this.handleToolCall(request);
          break;

        case 'resources/list':
          await this.handleResourcesList(request);
          break;

        case 'resources/read':
          await this.handleResourceRead(request);
          break;

        case 'ping':
          this.sendResponse(request.id, {});
          break;

        default:
          this.sendError(request.id, -32601, 'Method not found', `Unknown method: ${request.method}`);
      }
    } catch (error) {
      const errorResponse = createMCPErrorResponse(error as Error) as { error: any };
      this.sendError(request.id, -32603, 'Internal error', errorResponse.error);
    }
  }

  private async handleInitialize(request: MCPRequest) {
    const { params } = request;
    
    this.sendResponse(request.id, {
      protocolVersion: '2024-11-05',
      capabilities: {
        tools: {},
        resources: {}
      },
      serverInfo: {
        name: 'cursor-background-agents-mcp',
        version: '1.0.0'
      }
    });
  }

  private handleInitialized(request: MCPRequest) {
    this.initialized = true;
    // No response needed for notification
  }

  private async handleToolsList(request: MCPRequest) {
    try {
      const manifest = (await getManifest()) as MCPManifest;
      const tools = manifest.tools.map(tool => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema
      }));
      
      this.sendResponse(request.id, { tools });
    } catch (error) {
      const errorResponse = createMCPErrorResponse(error as Error) as { error: any };
      this.sendError(request.id, -32603, 'Failed to list tools', errorResponse.error);
    }
  }

  private async handleToolCall(request: MCPRequest) {
    try {
      const { name, arguments: args } = request.params;
      
      if (!name || typeof name !== 'string') {
        this.sendError(request.id, -32602, 'Invalid params', 'Tool name is required');
        return;
      }

      const result = await invokeTool(name, args || {});
      this.sendResponse(request.id, {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2)
          }
        ]
      });
    } catch (error) {
      const errorResponse = createMCPErrorResponse(error as Error);
      this.sendError(request.id, -32603, 'Tool execution failed', (errorResponse as { error: any }).error);
    }
  }

  private async handleResourcesList(request: MCPRequest) {
    try {
      const manifest = (await getManifest()) as MCPManifest;
      const resources = manifest.resources.map(resource => ({
        uri: `cursor://${resource.name}`,
        name: resource.name,
        description: resource.description,
        mimeType: 'application/json'
      }));
      
      this.sendResponse(request.id, { resources });
    } catch (error) {
      const errorResponse = createMCPErrorResponse(error as Error) as { error: any };
      this.sendError(request.id, -32603, 'Failed to list resources', errorResponse.error);
    }
  }

  private async handleResourceRead(request: MCPRequest) {
    try {
      const { uri } = request.params;
      
      if (!uri || typeof uri !== 'string') {
        this.sendError(request.id, -32602, 'Invalid params', 'Resource URI is required');
        return;
      }

      // Extract resource name from URI (cursor://resourceName)
      const resourceName = uri.replace('cursor://', '');
      const result = await accessResource(resourceName);
      
      this.sendResponse(request.id, {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(result, null, 2)
          }
        ]
      });
    } catch (error) {
      const errorResponse = createMCPErrorResponse(error as Error);
      this.sendError(request.id, -32603, 'Failed to read resource', (errorResponse as { error: any }).error);
    }
  }

  private sendResponse(id: number | string | undefined, result: any) {
    const response: MCPResponse = {
      jsonrpc: '2.0',
      id,
      result
    };
    
    this.writeMessage(JSON.stringify(response));
  }

  private sendError(id: number | string | undefined, code: number, message: string, data?: any) {
    const response: MCPResponse = {
      jsonrpc: '2.0',
      id,
      error: {
        code,
        message,
        data
      }
    };
    
    this.writeMessage(JSON.stringify(response));
  }

  private writeMessage(message: string) {
    stdout.write(message + '\n');
  }

  private writeError(message: string) {
    stderr.write(`Error: ${message}\n`);
  }
}

// Start the server
if (require.main === module) {
  new MCPStdioServer();
}

export { MCPStdioServer };