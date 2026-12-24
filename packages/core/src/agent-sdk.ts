/**
 * Agent SDK abstraction layer.
 *
 * Provides a unified interface for provider-native Agent SDKs.
 * Each provider's Agent SDK handles multi-turn agent loops, tool calling,
 * memory, subagents, and orchestration — far beyond single API calls.
 *
 * Supported Agent SDKs:
 * - Anthropic: @anthropic-ai/claude-agent-sdk (query(), subagents)
 * - OpenAI: @openai/agents (Agent, run, handoffs)
 * - Google: @google/adk (LlmAgent, workflows)
 * - Mistral: @mistralai/mistralai (Beta.Agents, connectors)
 * - xAI: @xai-official/sdk (responses API with server tools)
 * - Groq: groq SDK + Compound agent system
 */

/** A tool call requested by the model. */
export interface AgentToolCall {
  id: string;
  name: string;
  /** Arguments as JSON text, exactly as the model wrote them */
  arguments: string;
}

/** A single message in an agent conversation. */
export interface AgentMessage {
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  /** Tool call ID, if this message is a tool result */
  toolCallId?: string;
  /** Tool name, if this message is a tool result */
  toolName?: string;
  /** True if this message is a tool result that reports a failure */
  isError?: boolean;
  /** Tools the assistant called in this message */
  toolCalls?: AgentToolCall[];
  /** The provider's original message, sent back unchanged when the same provider continues */
  native?: { provider: string; message: unknown };
}

/** A tool definition for an agent. */
export interface AgentTool {
  name: string;
  description: string;
  /** JSON Schema for parameters */
  parameters: Record<string, unknown>;
  /** Execute the tool and return the result */
  execute(input: Record<string, unknown>): Promise<string>;
}

/** Configuration for running an agent. */
export interface AgentConfig {
  /** Model to use */
  model: string;
  /** System instruction */
  instruction?: string;
  /** Tools available to the agent */
  tools?: AgentTool[];
  /** Maximum turns (tool call + response cycles) */
  maxTurns?: number;
  /** Maximum total cost in USD */
  maxCost?: number;
  /** Conversation history to continue from */
  history?: AgentMessage[];
}

/** Result from running an agent. */
export interface AgentResult {
  /** Final output from the agent */
  output: string;
  /** Full conversation history */
  history: AgentMessage[];
  /** Number of tool calls made */
  toolCallCount: number;
  /** Token usage */
  usage?: { inputTokens: number; outputTokens: number; totalTokens: number };
  /** Estimated cost in USD */
  cost?: number;
  /** Error if the agent failed */
  error?: string;
}

/**
 * Unified Agent SDK interface.
 * Implementations wrap provider-native Agent SDKs.
 */
export interface AgentSDK {
  /** Provider identifier */
  provider: string;

  /**
   * Run an agent with the given prompt and config.
   * Handles the full agent loop: tool calls, responses, memory.
   */
  run(prompt: string, config: AgentConfig): Promise<AgentResult>;

  /**
   * Run an agent with streaming output.
   * Yields messages as the agent works through the task.
   */
  runStream?(
    prompt: string,
    config: AgentConfig,
  ): AsyncIterable<AgentMessage>;

  /**
   * Check if the Agent SDK is available (npm package installed).
   */
  isAvailable(): boolean;
}

/**
 * Registry of Agent SDK implementations.
 */
export class AgentSDKRegistry {
  private sdks = new Map<string, AgentSDK>();

  /** Register an Agent SDK implementation. */
  register(sdk: AgentSDK): void {
    this.sdks.set(sdk.provider.toLowerCase(), sdk);
  }

  /** Get an Agent SDK by provider. */
  get(provider: string): AgentSDK | undefined {
    return this.sdks.get(provider.toLowerCase());
  }

  /** List available providers with Agent SDK support. */
  listAvailable(): string[] {
    return Array.from(this.sdks.entries())
      .filter(([, sdk]) => sdk.isAvailable())
      .map(([provider]) => provider);
  }

  /** Check if a provider has an Agent SDK. */
  has(provider: string): boolean {
    return this.sdks.has(provider.toLowerCase());
  }
}
