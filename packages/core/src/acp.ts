/**
 * Agent Client Protocol (ACP) integration.
 *
 * ACP standardizes communication between code editors/IDEs and AI-powered
 * coding agents. It uses JSON-RPC 2.0 over stdio for communication.
 *
 * Key concepts:
 * - Sessions: Conversational context between client and agent
 * - Prompts: User input to the agent
 * - Responses: Agent output, including tool calls and edits
 *
 * @see https://github.com/agentclientprotocol/typescript-sdk
 */

/** ACP session state */
export enum ACPSessionState {
  IDLE = "idle",
  PROCESSING = "processing",
  WAITING_FOR_INPUT = "waiting_for_input",
  COMPLETED = "completed",
  ERROR = "error",
}

/** ACP message */
export interface ACPMessage {
  /** Message ID */
  id: string;
  /** Message type */
  type: "prompt" | "response" | "tool_call" | "tool_result" | "notification";
  /** Message content */
  content: string;
  /** Tool name (for tool calls/results) */
  toolName?: string;
  /** Tool arguments (for tool calls) */
  toolArgs?: Record<string, unknown>;
  /** Timestamp */
  timestamp: number;
}

/** ACP session */
export interface ACPSession {
  /** Session ID */
  id: string;
  /** Current state */
  state: ACPSessionState;
  /** Messages in this session */
  messages: ACPMessage[];
  /** Created at */
  createdAt: number;
  /** Last activity */
  lastActivity: number;
}

/** ACP server info */
export interface ACPInfo {
  /** Agent name */
  name: string;
  /** Agent version */
  version: string;
  /** Supported capabilities */
  capabilities: string[];
}

/**
 * ACP Server — handles communication from IDE clients.
 *
 * Receives prompts from the IDE, processes them using the agent SDK,
 * and returns responses including tool calls and file edits.
 */
export class ACPHandler {
  private sessions = new Map<string, ACPSession>();
  private info: ACPInfo;

  constructor(info: ACPInfo) {
    this.info = info;
  }

  /** Get server info */
  getInfo(): ACPInfo {
    return this.info;
  }

  /** Create a new session */
  createSession(): ACPSession {
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const session: ACPSession = {
      id: sessionId,
      state: ACPSessionState.IDLE,
      messages: [],
      createdAt: Date.now(),
      lastActivity: Date.now(),
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  /** Get a session */
  getSession(sessionId: string): ACPSession | undefined {
    return this.sessions.get(sessionId);
  }

  /** Handle a prompt from the client */
  handlePrompt(sessionId: string, content: string): ACPMessage {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return {
        id: `msg-${Date.now()}`,
        type: "response",
        content: `Session not found: ${sessionId}`,
        timestamp: Date.now(),
      };
    }

    session.state = ACPSessionState.PROCESSING;
    session.lastActivity = Date.now();

    const message: ACPMessage = {
      id: `msg-${Date.now()}`,
      type: "prompt",
      content,
      timestamp: Date.now(),
    };

    session.messages.push(message);
    return message;
  }

  /** Add a response to a session */
  addResponse(sessionId: string, content: string, type: "response" | "tool_call" | "tool_result" = "response"): ACPMessage {
    const session = this.sessions.get(sessionId);
    if (!session) return { id: "", type: "response", content: "Session not found", timestamp: Date.now() };

    const message: ACPMessage = {
      id: `msg-${Date.now()}`,
      type,
      content,
      timestamp: Date.now(),
    };

    session.messages.push(message);
    session.lastActivity = Date.now();

    if (type === "response") {
      session.state = ACPSessionState.IDLE;
    }

    return message;
  }

  /** List active sessions */
  listSessions(): ACPSession[] {
    return Array.from(this.sessions.values());
  }
}

/**
 * ACP Client — connects to an ACP-compatible agent over stdio.
 *
 * Communicates using JSON-RPC 2.0 protocol.
 */
export class ACPClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /** Initialize connection */
  async initialize(): Promise<ACPInfo> {
    const response = await fetch(`${this.baseUrl}/initialize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "initialize",
        params: { protocolVersion: "1.0" },
        id: 1,
      }),
    });

    if (!response.ok) {
      throw new Error(`ACP initialization failed: ${response.status}`);
    }

    const data = await response.json();
    return data.result;
  }

  /** Send a prompt */
  async sendPrompt(sessionId: string, content: string): Promise<ACPMessage> {
    const response = await fetch(`${this.baseUrl}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "prompt",
        params: { sessionId, content },
        id: Date.now(),
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to send prompt: ${response.status}`);
    }

    const data = await response.json();
    return data.result;
  }
}
