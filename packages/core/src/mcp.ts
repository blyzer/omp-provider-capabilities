/**
 * Model Context Protocol (MCP) integration via the official SDK.
 *
 * Uses `@modelcontextprotocol/sdk` for full protocol compliance:
 * - Stdio transport (primary MCP transport for agent communication)
 * - SSE transport for HTTP-based agents
 * - Streamable HTTP transport for remote servers
 * - Zod-based type-safe tool registration
 * - OAuth authentication
 * - Session management, progress notifications, cancellation
 * - Resources, prompts, and skills extensions
 *
 * The official SDK is maintained by the MCP spec authors and used by
 * reference projects (cursor-bridge, agy-supervisor).
 *
 * @see https://modelcontextprotocol.io/
 * @see https://github.com/modelcontextprotocol/typescript-sdk
 */

// Re-export the official SDK types and classes for direct use
export { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
export { Server } from "@modelcontextprotocol/sdk/server/index.js";
export { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
export { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
export { Client } from "@modelcontextprotocol/sdk/client/index.js";
export { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
export { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
export { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Re-export types from the official SDK
export type {
  CallToolResult,
  ToolAnnotations,
  Implementation,
  Result,
} from "@modelcontextprotocol/sdk/types.js";

// Re-export Zod for type-safe tool schemas
export { z } from "zod";

// ═══════════════════════════════════════════════════════════════════════════
// Compatibility layer — our types mapped to the official SDK
// ═══════════════════════════════════════════════════════════════════════════

/** MCP tool definition (compatibility with our previous API) */
export interface MCPTool {
  /** Tool name */
  name: string;
  /** Tool description */
  description: string;
  /** JSON Schema for parameters */
  inputSchema: Record<string, unknown>;
}

/** MCP tool call request */
export interface MCPToolCall {
  /** Tool name */
  name: string;
  /** Tool arguments */
  arguments: Record<string, unknown>;
}

/** MCP tool call result */
export interface MCPToolResult {
  /** Whether the call succeeded */
  success: boolean;
  /** Result content */
  content: Array<{ type: string; text?: string; data?: unknown }>;
  /** Error message if failed */
  error?: string;
}

/** MCP server capabilities */
export interface MCPCapabilities {
  tools?: {
    listChanged?: boolean;
  };
  resources?: {
    subscribe?: boolean;
    listChanged?: boolean;
  };
  prompts?: {
    listChanged?: boolean;
  };
}

/** MCP server info */
export interface MCPServerInfo {
  name: string;
  version: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// High-level wrapper — creates a stdio MCP server with our API
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Creates an MCP server using the official SDK with stdio transport.
 *
 * This is the primary way to create an MCP server for agent communication.
 * The stdio transport is the standard way agents communicate with MCP servers.
 *
 * @example
 * ```typescript
 * import { createMCPServer, z } from "@omp-provider-capabilities/core";
 *
 * const server = await createMCPServer({ name: "my-server", version: "1.0.0" });
 *
 * server.registerTool(
 *   "greet",
 *   {
 *     title: "Greet someone",
 *     description: "Says hello to the given name",
 *     inputSchema: z.object({ name: z.string() }),
 *   },
 *   async ({ name }) => ({
 *     content: [{ type: "text", text: `Hello, ${name}!` }],
 *   }),
 * );
 *
 * // Start listening on stdio
 * await server.connect(new StdioServerTransport());
 * ```
 */
export async function createMCPServer(
  info: MCPServerInfo,
): Promise<import("@modelcontextprotocol/sdk/server/mcp.js").McpServer> {
  const { McpServer: OfficialMcpServer } = await import(
    "@modelcontextprotocol/sdk/server/mcp.js"
  );
  return new OfficialMcpServer(info);
}

/**
 * Creates an MCP server and connects it to stdio transport.
 *
 * Convenience method that creates the server and starts listening immediately.
 *
 * @example
 * ```typescript
 * import { createStdioMCPServer, z } from "@omp-provider-capabilities/core";
 *
 * const server = await createStdioMCPServer({ name: "my-server", version: "1.0.0" });
 *
 * server.registerTool(
 *   "calculate",
 *   {
 *     title: "Calculate",
 *     description: "Performs a calculation",
 *     inputSchema: z.object({ expression: z.string() }),
 *   },
 *   async ({ expression }) => ({
 *     content: [{ type: "text", text: String(eval(expression)) }],
 *   }),
 * );
 * ```
 */
export async function createStdioMCPServer(
  info: MCPServerInfo,
): Promise<import("@modelcontextprotocol/sdk/server/mcp.js").McpServer> {
  const { McpServer: OfficialMcpServer } = await import(
    "@modelcontextprotocol/sdk/server/mcp.js"
  );
  const { StdioServerTransport } = await import(
    "@modelcontextprotocol/sdk/server/stdio.js"
  );

  const server = new OfficialMcpServer(info);
  await server.connect(new StdioServerTransport());
  return server;
}

// ═══════════════════════════════════════════════════════════════════════════
// Legacy compatibility — MCPClient wrapper (deprecated, use McpServer directly)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * @deprecated Use `McpServer` from the official SDK directly.
 * This wrapper is kept for backward compatibility.
 */
export class MCPClient {
  private tools = new Map<string, MCPTool>();
  private handlers = new Map<
    string,
    (args: Record<string, unknown>) => Promise<string>
  >();
  private serverInfo: MCPServerInfo;

  constructor(info: MCPServerInfo) {
    this.serverInfo = info;
  }

  /** Register a tool */
  registerTool(
    tool: MCPTool,
    handler: (args: Record<string, unknown>) => Promise<string>,
  ): void {
    this.tools.set(tool.name, tool);
    this.handlers.set(tool.name, handler);
  }

  /** List available tools */
  listTools(): MCPTool[] {
    return Array.from(this.tools.values());
  }

  /** Call a tool */
  async callTool(call: MCPToolCall): Promise<MCPToolResult> {
    const handler = this.handlers.get(call.name);
    if (!handler) {
      return {
        success: false,
        content: [{ type: "error", text: `Tool not found: ${call.name}` }],
        error: `Tool not found: ${call.name}`,
      };
    }

    try {
      const result = await handler(call.arguments);
      return {
        success: true,
        content: [{ type: "text", text: result }],
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      return {
        success: false,
        content: [{ type: "error", text: error }],
        error,
      };
    }
  }

  /** Get server info */
  getInfo(): MCPServerInfo {
    return this.serverInfo;
  }

  /** Get capabilities */
  getCapabilities(): MCPCapabilities {
    return {
      tools: { listChanged: false },
    };
  }
}

/**
 * @deprecated Use `Client` with `StdioClientTransport` from the official SDK.
 * This wrapper is kept for backward compatibility.
 */
export class RemoteMCPClient {
  private baseUrl: string;
  private tools: MCPTool[] = [];

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /** Discover available tools */
  async discoverTools(): Promise<MCPTool[]> {
    const response = await fetch(`${this.baseUrl}/tools`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "tools/list", id: 1 }),
    });

    if (!response.ok) {
      throw new Error(`Failed to discover tools: ${response.status}`);
    }

    const data = await response.json();
    this.tools = data.result?.tools || [];
    return this.tools;
  }

  /** Call a remote tool */
  async callTool(
    name: string,
    args: Record<string, unknown>,
  ): Promise<MCPToolResult> {
    const response = await fetch(`${this.baseUrl}/tools`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "tools/call",
        params: { name, arguments: args },
        id: Date.now(),
      }),
    });

    if (!response.ok) {
      return {
        success: false,
        content: [{ type: "error", text: `HTTP error: ${response.status}` }],
        error: `HTTP error: ${response.status}`,
      };
    }

    const data = await response.json();
    return {
      success: !data.error,
      content:
        data.result?.content || [{ type: "text", text: JSON.stringify(data.result) }],
      error: data.error?.message,
    };
  }

  /** Get discovered tools */
  getTools(): MCPTool[] {
    return this.tools;
  }
}
