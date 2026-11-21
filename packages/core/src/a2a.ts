/**
 * Agent-to-Agent (A2A) Protocol implementation.
 *
 * Implements the A2A Protocol (Linux Foundation, v1.0) for cross-provider
 * agent delegation. A2A standardizes how agents discover each other,
 * delegate tasks, exchange results, and manage task lifecycles.
 *
 * Key concepts:
 * - AgentCard: Agent's capabilities and metadata (discovery)
 * - Task: Delegated work unit with lifecycle states
 * - Message: Communication between agents
 * - Artifact: Results produced by agents
 *
 * Transports: JSON-RPC 2.0, HTTP+JSON/REST, gRPC
 *
 * @see https://a2a-protocol.org/
 * @see https://github.com/a2aproject/a2a-js
 */

import type { AgentSDK, AgentConfig, AgentResult } from "./agent-sdk.js";

/** A2A task lifecycle states */
export enum A2ATaskStatus {
  SUBMITTED = "submitted",
  WORKING = "working",
  INPUT_REQUIRED = "input-required",
  COMPLETED = "completed",
  FAILED = "failed",
  CANCELLED = "cancelled",
  TIMEOUT = "timeout",
}

/** Agent capability description */
export interface A2ACapability {
  /** Unique identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Description of what this capability does */
  description: string;
  /** Input schema (JSON Schema) */
  inputSchema?: Record<string, unknown>;
  /** Output schema (JSON Schema) */
  outputSchema?: Record<string, unknown>;
}

/** Agent Card — published by A2A servers for discovery */
export interface AgentCard {
  /** Agent name */
  name: string;
  /** Agent description */
  description: string;
  /** Provider identifier */
  provider: string;
  /** A2A protocol version */
  version: string;
  /** Capabilities this agent offers */
  capabilities: A2ACapability[];
  /** URL for A2A JSON-RPC endpoint */
  url: string;
  /** Supported transports */
  defaultInputModes?: string[];
  defaultOutputModes?: string[];
}

/** A2A message */
export interface A2AMessage {
  /** Message ID */
  messageId: string;
  /** Task ID this message belongs to */
  taskId: string;
  /** Message content */
  content: string;
  /** Message type */
  kind: "prompt" | "result" | "status-update" | "artifact";
  /** Timestamp */
  timestamp: number;
}

/** A2A task */
export interface A2ATask {
  /** Task ID */
  id: string;
  /** Current status */
  status: A2ATaskStatus;
  /** Messages exchanged for this task */
  messages: A2AMessage[];
  /** Artifacts produced */
  artifacts?: Array<{ name: string; content: string; mimeType?: string }>;
  /** Created at */
  createdAt: number;
  /** Updated at */
  updatedAt: number;
  /** Error message if failed */
  error?: string;
}

/** A2A server configuration */
export interface A2AConfig {
  /** Agent name */
  name: string;
  /** Agent description */
  description: string;
  /** Provider identifier */
  provider: string;
  /** Base URL for the A2A endpoint */
  baseUrl: string;
  /** Agent SDK to use for execution */
  agentSdk: AgentSDK;
  /** Capabilities to advertise */
  capabilities: A2ACapability[];
  /** Task timeout in milliseconds */
  taskTimeout?: number;
}

/**
 * A2A Server — exposes an agent as an A2A-compatible service.
 *
 * Other agents can discover this agent via its AgentCard and delegate
 * tasks using the A2A protocol.
 */
export class A2AServer {
  private config: A2AConfig;
  private tasks = new Map<string, A2ATask>();
  private agentSdk: AgentSDK;

  constructor(config: A2AConfig) {
    this.config = config;
    this.agentSdk = config.agentSdk;
  }

  /** Get the AgentCard for discovery */
  getAgentCard(): AgentCard {
    return {
      name: this.config.name,
      description: this.config.description,
      provider: this.config.provider,
      version: "1.0.0",
      capabilities: this.config.capabilities,
      url: `${this.config.baseUrl}/.well-known/agent.json`,
      defaultInputModes: ["text"],
      defaultOutputModes: ["text"],
    };
  }

  /**
   * Send a task to this agent (A2A protocol method).
   */
  async sendTask(message: A2AMessage): Promise<A2ATask> {
    const taskId = message.taskId || `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    const task: A2ATask = {
      id: taskId,
      status: A2ATaskStatus.SUBMITTED,
      messages: [message],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.tasks.set(taskId, task);

    // Start processing asynchronously
    this.processTask(taskId).catch((err) => {
      const task = this.tasks.get(taskId);
      if (task) {
        task.status = A2ATaskStatus.FAILED;
        task.error = err.message;
        task.updatedAt = Date.now();
      }
    });

    return task;
  }

  /**
   * Get task status (A2A protocol method).
   */
  getTask(taskId: string): A2ATask | undefined {
    return this.tasks.get(taskId);
  }

  /**
   * Cancel a task (A2A protocol method).
   */
  cancelTask(taskId: string): A2ATask | undefined {
    const task = this.tasks.get(taskId);
    if (task && [A2ATaskStatus.WORKING, A2ATaskStatus.INPUT_REQUIRED].includes(task.status)) {
      task.status = A2ATaskStatus.CANCELLED;
      task.updatedAt = Date.now();
    }
    return task;
  }

  /**
   * Process a task using the underlying Agent SDK.
   */
  private async processTask(taskId: string): Promise<void> {
    const task = this.tasks.get(taskId);
    if (!task) return;

    task.status = A2ATaskStatus.WORKING;
    task.updatedAt = Date.now();

    try {
      const prompt = task.messages
        .filter((m) => m.kind === "prompt")
        .map((m) => m.content)
        .join("\n");

      const config: AgentConfig = {
        model: this.config.provider,
        instruction: this.config.description,
      };

      const result: AgentResult = await this.agentSdk.run(prompt, config);

      if (result.error) {
        task.status = A2ATaskStatus.FAILED;
        task.error = result.error;
      } else {
        task.status = A2ATaskStatus.COMPLETED;
        task.artifacts = [{ name: "result", content: result.output }];

        // Add result message
        task.messages.push({
          messageId: `msg-${Date.now()}`,
          taskId,
          content: result.output,
          kind: "result",
          timestamp: Date.now(),
        });
      }
    } catch (err) {
      task.status = A2ATaskStatus.FAILED;
      task.error = err instanceof Error ? err.message : String(err);
    }

    task.updatedAt = Date.now();
  }
}

/**
 * A2A Client — discovers and delegates tasks to A2A-compatible agents.
 */
export class A2AClient {
  private discoveredAgents = new Map<string, AgentCard>();

  /**
   * Discover an agent by fetching its AgentCard.
   */
  async discoverAgent(url: string): Promise<AgentCard> {
    const agentCardUrl = `${url}/.well-known/agent.json`;
    const response = await fetch(agentCardUrl);

    if (!response.ok) {
      throw new Error(`Failed to discover agent at ${agentCardUrl}: ${response.status}`);
    }

    const card: AgentCard = await response.json();
    this.discoveredAgents.set(card.name, card);
    return card;
  }

  /**
   * List discovered agents.
   */
  listAgents(): AgentCard[] {
    return Array.from(this.discoveredAgents.values());
  }

  /**
   * Send a task to a remote agent.
   */
  async sendTask(agentUrl: string, message: A2AMessage): Promise<A2ATask> {
    const response = await fetch(`${agentUrl}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      throw new Error(`Failed to send task: ${response.status} ${await response.text()}`);
    }

    return response.json();
  }

  /**
   * Get task status from a remote agent.
   */
  async getTask(agentUrl: string, taskId: string): Promise<A2ATask> {
    const response = await fetch(`${agentUrl}/tasks/${taskId}`);

    if (!response.ok) {
      throw new Error(`Failed to get task: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Cancel a task on a remote agent.
   */
  async cancelTask(agentUrl: string, taskId: string): Promise<A2ATask> {
    const response = await fetch(`${agentUrl}/tasks/${taskId}/cancel`, {
      method: "POST",
    });

    if (!response.ok) {
      throw new Error(`Failed to cancel task: ${response.status}`);
    }

    return response.json();
  }
}
