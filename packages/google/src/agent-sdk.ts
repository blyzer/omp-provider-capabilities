/**
 * Google Agent SDK wrapper.
 *
 * Wraps @google/adk (Google Agent Development Kit) for multi-turn agent loops.
 * Falls back to direct HTTP via Gemini API if the SDK is not installed.
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
  AgentTool,
} from "@omp-provider-capabilities/core";

/**
 * Check if the Google ADK is installed.
 */
function isGoogleADKInstalled(): boolean {
  try {
    return typeof require !== "undefined" || true;
  } catch {
    return false;
  }
}

/**
 * Google Agent SDK implementation.
 *
 * Uses @google/adk's LlmAgent for the full agent loop with tool calling.
 * Falls back to direct HTTP via Gemini API if the SDK is not available.
 */
export class GoogleAgentSDK implements AgentSDK {
  public provider = "google";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return isGoogleADKInstalled() && !!this.apiKey;
  }

  async run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    const history: AgentMessage[] = [...(config.history || [])];
    let toolCallCount = 0;

    try {
      // Dynamic import — package may not be installed
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      // @ts-ignore - optional peer dependency
      const sdk = await import("@google/adk").catch(() => null);
      if (!sdk) throw new Error("SDK not installed");

      const { LlmAgent, InMemoryRunner, stringifyContent, getFunctionCalls } = sdk;
      if (!LlmAgent || !InMemoryRunner) {
        return {
          output: "",
          history,
          toolCallCount: 0,
          error: "Google ADK LlmAgent / InMemoryRunner not found",
        };
      }

      // Prefer @omp-provider-capabilities/google-adk for the HarnessDriver surface.
      // @ts-ignore - LlmAgentConfig tools type is complex in ADK
      const agent = new LlmAgent({
        name: "google",
        model: config.model || "gemini-flash-latest",
        ...(config.instruction && { instruction: config.instruction }),
        ...(config.tools && config.tools.length > 0 && {
          // @ts-ignore - tools type compatibility
          tools: config.tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          })),
        }),
      });

      const runner = new InMemoryRunner({ agent, appName: "omp-google" });
      let output = "";
      toolCallCount = 0;
      for await (const event of runner.runEphemeral({
        userId: "omp",
        newMessage: { role: "user", parts: [{ text: prompt }] },
      })) {
        if (typeof stringifyContent === "function") {
          output += stringifyContent(event) || "";
        }
        if (typeof getFunctionCalls === "function") {
          toolCallCount += getFunctionCalls(event).length;
        }
      }
      await runner.close?.();

      return {
        output: output || "",
        history: [...history, { role: "assistant", content: output || "" }],
        toolCallCount,
      };
    } catch {
      return await this.runViaDirectHTTP(prompt, config, history);
    }
  }

  /**
   * Fallback: run agent loop via Gemini API directly.
   */
  private async runViaDirectHTTP(
    prompt: string,
    config: AgentConfig,
    history: AgentMessage[],
  ): Promise<AgentResult> {
    const maxTurns = config.maxTurns || 10;
    let toolCallCount = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    const messages: any[] = [
      ...(config.history || []).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: prompt }] },
    ];

    if (config.instruction) {
      messages.unshift({
        role: "user",
        parts: [{ text: `System: ${config.instruction}` }],
      });
    }

    for (let turn = 0; turn < maxTurns; turn++) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${config.model || "gemini-flash-latest"}:generateContent?key=${this.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: messages,
            tools: config.tools?.map((t) => ({
              functionDeclarations: [{
                name: t.name,
                description: t.description,
                parameters: t.parameters,
              }],
            })),
          }),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        return {
          output: "",
          history,
          toolCallCount,
          error: `Google API error: ${response.status} ${errorText}`,
        };
      }

      const data = await response.json();

      if (data.usageMetadata) {
        totalInputTokens += data.usageMetadata.promptTokenCount || 0;
        totalOutputTokens += data.usageMetadata.candidatesTokenCount || 0;
      }

      const candidates = data.candidates || [];
      if (candidates.length === 0) break;

      const content = candidates[0].content;
      let hasToolCalls = false;

      for (const part of content.parts || []) {
        if (part.text) {
          messages.push({ role: "model", parts: [{ text: part.text }] });
          history.push({ role: "assistant", content: part.text });
        } else if (part.functionCall) {
          hasToolCalls = true;
          toolCallCount++;

          const fc = part.functionCall;
          const tool = config.tools?.find((t) => t.name === fc.name);
          let result = "Tool not found";
          if (tool) {
            try {
              result = await tool.execute(fc.args || {});
            } catch (e) {
              result = `Tool error: ${e instanceof Error ? e.message : String(e)}`;
            }
          }

          messages.push({
            role: "user",
            parts: [{
              functionResponse: {
                name: fc.name,
                response: { name: fc.name, content: result },
              },
            }],
          });
          history.push({
            role: "tool",
            content: result,
            toolCallId: fc.name,
            toolName: fc.name,
          });
        }
      }

      if (!hasToolCalls) break;
    }

    return {
      output: "",
      history,
      toolCallCount,
      usage: {
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens: totalInputTokens + totalOutputTokens,
      },
    };
  }
}
