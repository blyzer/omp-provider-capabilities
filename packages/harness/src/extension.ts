/**
 * Extension entry point for harness orchestration.
 *
 * Wires the harness orchestration system into OMP's ExtensionAPI:
 * - Registers LLM-callable tools for harness control
 * - Registers slash commands for inspection
 * - Registers settings for configuration
 * - Subscribes to lifecycle events
 */

import {
	HarnessOrchestrator,
	type OrchestratorConfig,
} from "./orchestrator";
import { harnessRegistry } from "./registry";
import { createOmpRpcAdapter } from "./adapter/omp-rpc";
import { createClaudeCodeAdapter } from "./adapter/claude-code";
import { createCodexAppServerAdapter } from "./adapter/codex-app-server";

// These types would normally come from @oh-my-pi/pi-coding-agent
// but we define minimal interfaces for compilation
interface ExtensionAPI {
	setLabel(label: string): void;
	on(event: string, handler: (...args: any[]) => void): void;
	registerTool(tool: any): void;
	registerCommand(name: string, cmd: any): void;
	zod: any;
	logger: any;
	exec(command: string, args: string[], options?: any): Promise<any>;
}

/**
 * Initialize the harness orchestration extension.
 *
 * This function is called by OMP's extension loader.
 */
export function initHarnessOrchestrator(pi: ExtensionAPI, orchestrator?: HarnessOrchestrator): void {
	pi.setLabel("Harness Orchestration");

	// Register default harness adapters
	registerDefaultAdapters();

	pi.logger.info("Harness orchestration extension loaded");

	// Register the main tool for spawning harness sessions
	pi.registerTool({
		name: "harness_spawn",
		label: "Spawn External Harness",
		description:
			"Spawn an external coding-agent harness to execute a task. Selects the best harness based on capabilities.",
		parameters: pi.zod.object({
			task: pi.zod.string().describe("The task description or prompt"),
			harness: pi.zod
				.string()
				.optional()
				.describe(
					"Specific harness ID (e.g., 'omp-rpc', 'claude-code', 'codex-app-server'). Omitted for auto-selection.",
				),
			model: pi.zod
				.string()
				.optional()
				.describe("Model identifier (provider/model-id)"),
			workspace: pi.zod
				.string()
				.optional()
				.describe("Workspace path"),
			isolated: pi.zod
				.boolean()
				.optional()
				.describe("Run in isolated workspace"),
		}),
		async execute(_toolCallId: string, params: any) {
			const result = await spawnHarness(
				params,
				orchestrator,
			);
			return {
				content: [{ type: "text", text: result }],
			};
		},
	});

	// Register tool for listing available harnesses
	pi.registerTool({
		name: "harness_list",
		label: "List Harnesses",
		description: "List all available external coding-agent harnesses and their capabilities.",
		parameters: pi.zod.object({}),
		async execute() {
			const list = getHarnessList();
			return {
				content: [{ type: "text", text: list }],
			};
		},
	});

	// Register tool for checking session status
	pi.registerTool({
		name: "harness_status",
		label: "Harness Status",
		description: "Check the status of a running harness session.",
		parameters: pi.zod.object({
			sessionId: pi.zod.string().describe("The session ID"),
		}),
		async execute(_toolCallId: string, params: any) {
			const status = await getSessionStatus(params.sessionId, orchestrator);
			return {
				content: [{ type: "text", text: status }],
			};
		},
	});

	// Register tool for cancelling a session
	pi.registerTool({
		name: "harness_cancel",
		label: "Cancel Harness",
		description: "Cancel a running harness session.",
		parameters: pi.zod.object({
			sessionId: pi.zod.string().describe("The session ID"),
		}),
		async execute(_toolCallId: string, params: any) {
			const result = await cancelSession(params.sessionId, orchestrator);
			return {
				content: [{ type: "text", text: result }],
			};
		},
	});

	// Register slash commands
	pi.registerCommand("harness-list", {
		description: "List available harnesses",
		async run() {
			return getHarnessList();
		},
	});

	pi.registerCommand("harness-sessions", {
		description: "List active harness sessions",
		async run() {
			return getSessionList(orchestrator);
		},
	});

	// Register settings command
	pi.registerCommand("harness-settings", {
		description: "View and configure @omp-provider-capabilities settings",
		async run() {
			return getSettingsHelp();
		},
	});

	// Subscribe to session shutdown for cleanup
	pi.on("session_before_shutdown", async () => {
		if (orchestrator) {
			await orchestrator.dispose();
		}
	});
}

/**
 * Register default harness adapters.
 */
function registerDefaultAdapters(): void {
	// OMP RPC adapter (always available)
	harnessRegistry.register(createOmpRpcAdapter());

	// Claude Code adapter (if claude is installed)
	try {
		harnessRegistry.register(createClaudeCodeAdapter());
	} catch {
		// Claude Code not available
	}

	// Codex App Server adapter (if server is running)
	try {
		harnessRegistry.register(createCodexAppServerAdapter());
	} catch {
		// Codex App Server not available
	}
}

/**
 * Spawn a harness session.
 */
async function spawnHarness(
	params: {
		task: string;
		harness?: string;
		model?: string;
		workspace?: string;
		isolated?: boolean;
	},
	orchestrator?: HarnessOrchestrator,
): Promise<string> {
	const defaultOrchestrator = new HarnessOrchestrator({
		maxConcurrentSessions: 4,
		defaultTimeoutMs: 300000,
		autoApproveTools: false,
	});
	const orch = orchestrator || defaultOrchestrator;

	try {
		let session;
		if (params.harness) {
			session = await orch.startWith(params.harness, {
				task: params.task,
				model: params.model,
				workspacePath: params.workspace,
				isolated: params.isolated,
			});
		} else {
			session = await orch.start(
				{
					task: params.task,
					model: params.model,
					workspacePath: params.workspace,
					isolated: params.isolated,
				},
				{
					requiresCancellation: true,
					requiresPermissions: true,
				},
			);
		}

		return `Spawned harness session ${session.id} using ${session.harnessId}. State: ${session.state}`;
	} catch (error: any) {
		return `Error spawning harness: ${error.message}`;
	}
}

/**
 * Get list of available harnesses.
 */
function getHarnessList(): string {
	const drivers = harnessRegistry.list();
	if (drivers.length === 0) {
		return "No harnesses available.";
	}

	let output = "Available harnesses:\n\n";
	for (const driver of drivers) {
		const caps = driver.capabilities();
		output += `## ${driver.name} (${driver.id})\n`;
		output += `- Protocol: ${caps.protocol}\n`;
		output += `- Persistent sessions: ${caps.persistentSessions}\n`;
		output += `- Live steering: ${caps.liveSteering}\n`;
		output += `- Cancellation: ${caps.cancellation}\n`;
		output += `- Permission handling: ${caps.permissionHandling}\n`;
		output += `- Usage reporting: ${caps.usageReporting}\n\n`;
	}

	return output;
}

/**
 * Get session status.
 */
async function getSessionStatus(
	sessionId: string,
	orchestrator?: HarnessOrchestrator,
): Promise<string> {
	const defaultOrchestrator = new HarnessOrchestrator();
	const orch = orchestrator || defaultOrchestrator;

	const status = await orch.status(sessionId);
	if (!status) {
		return `Session ${sessionId} not found.`;
	}

	let output = `Session ${sessionId}:\n`;
	output += `- State: ${status.state}\n`;
	output += `- Turn active: ${status.turnActive}\n`;
	if (status.turnNumber !== undefined) {
		output += `- Turn number: ${status.turnNumber}\n`;
	}
	if (status.usage) {
		output += `- Input tokens: ${status.usage.inputTokens}\n`;
		output += `- Output tokens: ${status.usage.outputTokens}\n`;
		output += `- Requests: ${status.usage.requests}\n`;
	}
	if (status.error) {
		output += `- Error: ${status.error}\n`;
	}

	return output;
}

/**
 * Cancel a session.
 */
async function cancelSession(
	sessionId: string,
	orchestrator?: HarnessOrchestrator,
): Promise<string> {
	const defaultOrchestrator = new HarnessOrchestrator();
	const orch = orchestrator || defaultOrchestrator;

	try {
		await orch.cancel(sessionId);
		return `Session ${sessionId} cancelled.`;
	} catch (error: any) {
		return `Error cancelling session: ${error.message}`;
	}
}

/**
 * Get list of active sessions.
 */
function getSessionList(orchestrator?: HarnessOrchestrator): string {
	const defaultOrchestrator = new HarnessOrchestrator();
	const orch = orchestrator || defaultOrchestrator;

	const sessions = orch.listSessions();
	if (sessions.length === 0) {
		return "No active harness sessions.";
	}

	let output = "Active harness sessions:\n\n";
	for (const session of sessions) {
		output += `- ${session.id} (${session.harnessId}): ${session.state}\n`;
		if (session.workspacePath) {
			output += `  Workspace: ${session.workspacePath}\n`;
		}
	}

	return output;
}

/**
 * Get settings help text.
 */
function getSettingsHelp(): string {
	return `## @omp-provider-capabilities Settings

Configure all 19 packages under a single namespace in \`~/.omp/agent/config.yml\`:

\`\`\`yaml
ompProviderCapabilities:
  batch:
    enabled: true
    maxConcurrency: 5
    timeout: 3600
    pollInterval: 30
  harness:
    enabled: true
    maxConcurrentSessions: 3
    defaultSandbox: "native"
    useSandbox: false
    daemon:
      enabled: false          # Enable persistent session daemon
      timeout: 300            # Idle timeout in seconds
      maxSessions: 10         # Max sessions managed
  sandbox:
    ovnfsPath: ""             # Auto-detected if empty
    e2bApiUrl: ""             # Empty = E2B cloud
    e2bApiKey: ""             # For VibeMon/E2B sandboxes
  credentials:
    keychainEnabled: true
    sanitizeEnv: true
  anthropic:
    batch:
      enabled: true
    tools:
      enabled: true
  openai:
    batch:
      enabled: true
    tools:
      enabled: true
  xai:
    batch:
      enabled: true
    tools:
      enabled: true
\`\`\`

### Environment Variables

Override any setting with \`OMP_PROVIDER_CAPABILITIES_*\`:

\`\`\`bash
export OMP_PROVIDER_CAPABILITIES_HARNESS_DAEMON_ENABLED=true
export OMP_PROVIDER_CAPABILITIES_SANDBOX_E2B_API_KEY=your-key
export OMP_PROVIDER_CAPABILITIES_BATCH_MAX_CONCURRENCY=10
\`\`\`

### Daemon

The daemon (\`harness.daemon.enabled: true\`) provides:
- Session persistence across agent restarts
- State store for session IDs and progress
- Automatic cleanup of idle sessions
- Maximum session limits

### Commands

- \`/harness-list\` — List available harnesses
- \`/harness-sessions\` — List active sessions
- \`/harness-settings\` — Show this help

### Packages

All 19 packages share the same settings namespace:
core, keychain, harness, anthropic, openai, xai, openrouter,
qwen, together, mistral, cloudflare, junie, google, devin,
meta, deepseek, kimi, kiro, kilo
`;
}
