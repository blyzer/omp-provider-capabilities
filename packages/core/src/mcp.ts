/**
 * Model Context Protocol (MCP) integration.
 *
 * MCP standardizes how AI agents connect to external tools and data sources.
 * This module provides both MCP client (to use tools from other agents)
 * and MCP server (to expose tools to other agents).
 *
 * Key concepts:
 * - Tools: Functions that agents can call
 * - Resources: Data sources agents can read
 * - Prompts: Pre-defined prompt templates
 *
 * @see https://modelcontextprotocol.io/
 */

/** MCP tool definition */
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

/** MCP client implementation */
export class MCPClient {
  private tools = new Map<string, MCPTool>();
  private handlers = new Map<string, (args: Record<string, unknown>) => Promise<string>>();
  private serverInfo: MCPServerInfo;

  constructor(info: MCPServerInfo) {
    this.serverInfo = info;
  }

  /** Register a tool */
  registerTool(tool: MCPTool, handler: (args: Record<string, unknown>) => Promise<string>): void {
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
 * Remote MCP client — connects to an MCP server over stdio or HTTP.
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
  async callTool(name: string, args: Record<string, unknown>): Promise<MCPToolResult> {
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
      content: data.result?.content || [{ type: "text", text: JSON.stringify(data.result) }],
      error: data.error?.message,
    };
  }

  /** Get discovered tools */
  getTools(): MCPTool[] {
    return this.tools;
  }
}
