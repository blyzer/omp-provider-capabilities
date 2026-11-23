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

export { OpenAICompatibleBatchClient } from "./batch/openai-compatible.js";
export type { OpenAICompatibleBatchConfig } from "./batch/openai-compatible.js";

// Credential resolution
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
} from "./agent-sdk.js";

// Agent-to-Agent (A2A) protocol
export { A2AClient, A2AServer } from "./a2a.js";
export type {
  A2AConfig,
  A2AMessage,
  A2ATask,
  A2ATaskStatus,
  A2ACapability,
} from "./a2a.js";

// Agent Client Protocol (ACP)
export { ACPHandler, ACPClient } from "./acp.js";
export type {
  ACPMessage,
  ACPSession,
  ACPInfo,
  ACPSessionState,
} from "./acp.js";

// Model Context Protocol (MCP) — official SDK re-exports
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
  HarnessDaemonSettings,
  SandboxSettings,
  CredentialsSettings,
  ProviderBatchSettings,
  ProviderToolSettings,
} from "./settings.js";

// Auto-discovery settings registry
export {
  discoverPackages,
  getAllSettings,
  getPackageSettings,
  getUnifiedSettingsSummary,
  getUiLanguage,
  setSettingValue,
  BUILTIN_SETTINGS,
} from "./settings-registry.js";
export type {
  PluginSettingSchema,
  PackageSettingsDeclaration,
  SettingValue,
  DiscoveredPackage,
} from "./settings-registry.js";
