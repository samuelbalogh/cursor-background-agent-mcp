
import express, { Request, Response, NextFunction } from 'express';
import { getManifest } from './presentation/manifestController';
import { invokeTool, setToolExecutor } from './presentation/toolInvocationController';
import { accessResource } from './presentation/resourceAccessController';
import { HttpCursorApiClient } from './infrastructure/cursorApiClient';
import { CursorToolExecutionService } from './application/toolExecutionService';
import { createMCPErrorResponse, getHttpStatusForMCPError } from './domain/errors';

// Initialize dependencies
const apiKey = process.env.CURSOR_API_KEY;
if (!apiKey) {
  throw new Error("CURSOR_API_KEY environment variable is required");
}

const cursorClient = new HttpCursorApiClient(apiKey);
const toolExecutionService = new CursorToolExecutionService(cursorClient);

// Inject dependencies
setToolExecutor(toolExecutionService);

const app = express();
app.use(express.json());

// Manifest endpoint
app.get('/manifest', async (req: Request, res: Response) => {
  try {
    const manifest = await getManifest();
    res.json(manifest);
  } catch (err) {
    const errorResponse = createMCPErrorResponse(err as Error);
    const statusCode = getHttpStatusForMCPError(err as Error);
    res.status(statusCode).json(errorResponse);
  }
});
app.post('/tool-invoke', async (req: Request, res: Response) => {
  const { tool, input } = req.body;
  try {
    if (!tool || typeof tool !== "string") {
      return res.status(400).json({ error: "Missing or invalid 'tool' parameter" });
    }
    if (typeof input !== "object" || input === null) {
      return res.status(400).json({ error: "Missing or invalid 'input' parameter" });
    }
    const result = await invokeTool(tool, input);
    return res.json(result);
  } catch (err: any) {
    const errorResponse = createMCPErrorResponse(err as Error);
    const statusCode = getHttpStatusForMCPError(err as Error);
    return res.status(statusCode).json(errorResponse);
  }
});

app.post('/resource', async (req: Request, res: Response) => {
  const { resource, params } = req.body;
  try {
    if (!resource || typeof resource !== "string") {
      return res.status(400).json({ error: "Missing or invalid 'resource' parameter" });
    }
    const result = await accessResource(resource, params);
    return res.json(result);
  } catch (err: any) {
    const errorResponse = createMCPErrorResponse(err as Error);
    const statusCode = getHttpStatusForMCPError(err as Error);
    return res.status(statusCode).json(errorResponse);
  }
});

const PORT = process.env.PORT || 3000;

// Start server
app.listen(PORT, () => {
  console.log(`MCP Cursor Background Agents server running on port ${PORT}`);
  console.log(`Endpoints:`);
  console.log(`  GET  /manifest     - Get available tools and resources`);
  console.log(`  POST /tool-invoke  - Invoke a tool`);
  console.log(`  POST /resource     - Access a resource`);
});

export default app;
