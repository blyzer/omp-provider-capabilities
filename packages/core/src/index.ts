/**
 * @omp-provider-capabilities/core
 *
 * Shared infrastructure for OMP provider capabilities extensions.
 * Provides batch execution, credential resolution, capability registry,
 * beta features, and OpenAI-compatible batch client.
 */

// Batch infrastructure
export {
  BatchJobStatus,
  VALID_TRANSITIONS,
  canTransition,
} from "./batch/state-machine.js";
export type {
  BatchRequest,
  BatchResult,
  BatchJob,
} from "./batch/state-machine.js";
export type {
  BatchJobStatus as BatchJobStatusType,
  BatchRequest as BatchRequestType,
  BatchResult as BatchResultType,
  BatchJob as BatchJobType,
} from "./batch/state-machine.js";

export { BatchStore } from "./batch/persistence.js";
export { BatchEligibility } from "./batch/eligibility.js";
export type { EligibilityResult, EligibilityOptions } from "./batch/eligibility.js";

export { BatchClient, parseJsonl, parseResultLine, parseUsage, UnclearSubmissionError } from "./batch/client.js";
export type { BatchLimits, BatchSnapshot, CreatedBatch, FetchedResults } from "./batch/client.js";
export { registerBatchTools, resultText } from "./batch/tools.js";
export type { BatchToolOptions } from "./batch/tools.js";
export { OpenAICompatibleBatchClient } from "./batch/openai-compatible.js";
export type { OpenAICompatibleBatchConfig } from "./batch/openai-compatible.js";

// Credential eligibility for batch API (thin env var checker — OMP handles auth natively)
export { CredentialResolver } from "./credentials/resolver.js";
export type { ResolvedCredential, CredentialAdapter } from "./credentials/resolver.js";

// Provider capabilities
export {
  CapabilityRegistry,
  FeatureStatus,
  ProviderId,
} from "./providers/capabilities.js";
export type {
  FeatureDef,
  BatchCapability,
  ProviderCapability,
} from "./providers/capabilities.js";

// Beta features
export { BetaFeatureRegistry } from "./features/beta-features.js";
export type { BetaFeatureConfig } from "./features/beta-features.js";

// Agent SDK abstraction
export { AgentSDKRegistry } from "./agent-sdk.js";
export type {
  AgentMessage,
  AgentTool,
  AgentConfig,
  AgentResult,
  AgentSDK,
  AgentToolCall,
} from "./agent-sdk.js";
export {
  nativeMessage,
  readAgentResponse,
  runAgentLoop,
  runChatCompletionsAgent,
  safeToolArguments,
} from "./agent-loop.js";
export { runResponsesAgent } from "./responses-loop.js";
export type { ResponsesAgentOptions } from "./responses-loop.js";
export type { AgentLoopOptions, AgentTurn, ChatCompletionsOptions } from "./agent-loop.js";

// Model Context Protocol (MCP) — using official @modelcontextprotocol/sdk
export {
  McpServer,
  Server,
  StdioServerTransport,
  SSEServerTransport,
  Client,
  StdioClientTransport,
  SSEClientTransport,
  StreamableHTTPClientTransport,
  createMCPServer,
  createStdioMCPServer,
  // Legacy compatibility (deprecated)
  MCPClient,
  RemoteMCPClient,
  // Zod for type-safe tool schemas
  z,
} from "./mcp.js";
export type {
  MCPTool,
  MCPToolCall,
  MCPToolResult,
  MCPCapabilities,
  MCPServerInfo,
  CallToolResult,
  ToolAnnotations,
  Implementation,
  Result,
} from "./mcp.js";

// Settings system
export { agentFile } from "./config-file.js";
export {
  getSettings,
  writeSettings,
  getSettingsSummary,
  DEFAULT_SETTINGS,
} from "./settings.js";
export type {
  OmpProviderCapabilitiesSettings,
  BatchSettings,
  HarnessSettings,
  ProviderBatchSettings,
  ProviderToolSettings,
} from "./settings.js";

// The settings each package declares in its manifest
export { getPluginSetting, isPluginSettingEnabled, pluginsDirectory } from "./plugin-settings.js";
export type { PluginSettingOptions } from "./plugin-settings.js";

// The language of what the packages show
export { getUiLanguage, pickLanguage, t } from "./locale.js";
export type { MessageKey } from "./locale.js";

// Auto-discovery settings registry
export {
  discoverPackages,
  getAllSettings,
  getPackageSettings,
  getUnifiedSettingsSummary,
  setSettingValue,
  BUILTIN_SETTINGS,
} from "./settings-registry.js";
export type {
  PluginSettingSchema,
  PackageSettingsDeclaration,
  SettingValue,
  DiscoveredPackage,
} from "./settings-registry.js";

// Table-driven provider registration (B-10)
export { createTableRegistrar } from "./providers/table-registration.js";
export type {
  ProviderRow,
  RowDiscovery,
  RegistrarHost,
  ExistingProvider,
  RowOutcome,
  TableRegistrar,
} from "./providers/table-registration.js";
