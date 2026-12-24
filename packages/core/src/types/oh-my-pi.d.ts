/**
 * Type declarations for OMPv1 (pi-coding-agent) extension API.
 *
 * This file provides the minimal types needed for extension development
 * without pulling in the entire OMP source tree during compilation.
 *
 * Based on the actual OMPv1 extension API as found in:
 * - packages/coding-agent/src/extensibility/extensions/types.ts
 * - packages/omptype/src/zod.ts
 * - packages/coding-agent/examples/extensions/api-demo.ts
 */

// --- Zod-like schema builder (matches @oh-my-pi/omptype/zod) ---

interface ZodLikeSchema<T = unknown> {
  readonly _output: T;
  readonly isOptional: boolean;
  parse(value: unknown): T;
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: { message: string; issues: Array<{ path: PropertyKey[]; message: string }> } };
  describe(description: string): ZodLikeSchema<T>;
  default(value: Exclude<T, undefined> | (() => Exclude<T, undefined>)): ZodLikeSchema<Exclude<T, undefined>>;
  optional(): ZodLikeSchema<T | undefined>;
  nullable(): ZodLikeSchema<T | null>;
  refine(predicate: (value: T) => unknown, message?: string): ZodLikeSchema<T>;
  transform<U>(transformer: (value: T) => U): ZodLikeSchema<U>;
  min(bound: number): ZodLikeSchema<T>;
  max(bound: number): ZodLikeSchema<T>;
  int(): ZodLikeSchema<T>;
  positive(): ZodLikeSchema<T>;
  regex(expression: RegExp, message?: string): ZodLikeSchema<T>;
  url(): ZodLikeSchema<T>;
  trim(): ZodLikeSchema<T>;
  catch(fallback: T | (() => T)): ZodLikeSchema<T>;
  strict(): ZodLikeSchema<T>;
  passthrough(): ZodLikeSchema<T & Record<string, unknown>>;
  strip(): ZodLikeSchema<T>;
  partial(): T extends object ? ZodLikeSchema<Partial<T>> : ZodLikeSchema<T>;
}

declare module "@oh-my-pi/omptype/zod" {
  export function string(): ZodLikeSchema<string>;
  export function number(): ZodLikeSchema<number>;
  export function boolean(): ZodLikeSchema<boolean>;
  export function literal(value: string | number | boolean): ZodLikeSchema<string | number | boolean>;
  export { enumSchema as enum };
  export function enumSchema<T extends readonly string[]>(values: T): ZodLikeSchema<T[number]>;
  export function union(schemas: ZodLikeSchema<unknown>[]): ZodLikeSchema<unknown>;
  export function array(element: ZodLikeSchema<unknown>): ZodLikeSchema<unknown[]>;
  export function object(shape: Record<string, ZodLikeSchema<unknown>>): ZodLikeSchema<unknown>;
  export function record(keyOrValueSchema: ZodLikeSchema<unknown>, valueSchema?: ZodLikeSchema<unknown>): ZodLikeSchema<Record<string, unknown>>;
  export function unknown(): ZodLikeSchema<unknown>;
  export function any(): ZodLikeSchema<unknown>;
  export { nullSchema as null };
  export function nullSchema(): ZodLikeSchema<null>;
  export { undefinedSchema as undefined };
  export function undefinedSchema(): ZodLikeSchema<undefined>;

  export namespace z {
    export type infer<Schema> = Schema extends { readonly _output: infer Out } ? Out : never;
  }
}

// --- AI types ---
declare module "@oh-my-pi/pi-ai" {
  export interface TSchema {}
  export type Static<T> = Record<string, unknown>;
}

// --- Utils ---
declare module "@oh-my-pi/pi-utils" {
  export const logger: {
    debug(...args: unknown[]): void;
    info(...args: unknown[]): void;
    warn(...args: unknown[]): void;
    error(...args: unknown[]): void;
  };
}

// --- Main OMP coding agent extension API ---
declare module "@oh-my-pi/pi-coding-agent" {
  import type { TSchema, Static } from "@oh-my-pi/pi-ai";
  import type { logger as PiLogger } from "@oh-my-pi/pi-utils";
  import type * as zod from "@oh-my-pi/omptype/zod";

  export interface ExtensionContext {
    sessionManager: {
      getBranch(): Array<{ type: string; customType?: string; data?: unknown }>;
      getSessionFile(): string;
    };
    model?: { id: string };
    models?: { list(): Array<{ provider: string; name: string; authType?: "api-key" | "oauth" }> };
    modelRegistry?: unknown;
    cwd?: string;
    /** False in print mode and other modes where `ui` calls do nothing. */
    hasUI?: boolean;
    ui?: {
      custom<T>(
        fn: (
          tui: { requestRender(): void },
          theme: unknown,
          keybindings: unknown,
          done: (result?: T) => void,
        ) => {
          render(width: number): readonly string[];
          invalidate(): void;
          handleInput?(data: string): void;
        },
      ): Promise<T | undefined>;
      log(...args: unknown[]): void;
      error(...args: unknown[]): void;
      notify?(message: string, type?: "info" | "warning" | "error"): void;
    };
  }

  // --- OAuth types (matches @oh-my-pi/pi-ai/oauth/types) ---

  export interface OAuthCredentials {
    refresh: string;
    access: string;
    expires: number;
    email?: string;
    accountId?: string;
    orgId?: string;
    orgName?: string;
    region?: string;
  }

  export interface OAuthProviderInfo {
    id: string;
    name: string;
    available: boolean;
  }

  // --- Credential events ---

  export interface CredentialDisabledEvent {
    type: "credential_disabled";
    provider: string;
    disabledCause: string;
    credentialId?: number;
    email?: string;
    accountId?: string;
    orgId?: string;
    orgName?: string;
  }

  export interface ExtensionHandler<Event = unknown, Result = void> {
    (event: Event, ctx: ExtensionContext): Promise<Result | void> | Result | void;
  }

  export interface AgentToolResult<TDetails = unknown> {
    content: Array<{ type: string; text?: string; [key: string]: unknown }>;
    isError?: boolean;
    details?: TDetails;
  }

  export type AgentToolUpdateCallback<TDetails = unknown> = (
    update: Partial<AgentToolResult<TDetails>>,
  ) => void;

  export type ToolLoadMode = "essential" | "discoverable";
  export type ToolApproval = "read" | "write" | "exec";

  export interface ToolDefinition<TParams extends TSchema = TSchema, TDetails = unknown> {
    name: string;
    label: string;
    description: string;
    parameters: TParams;
    hidden?: boolean;
    defaultInactive?: boolean;
    loadMode?: ToolLoadMode;
    approval?: ToolApproval;
    execute(
      toolCallId: string,
      params: Static<TParams>,
      signal: AbortSignal | undefined,
      onUpdate: AgentToolUpdateCallback<TDetails> | undefined,
      ctx: ExtensionContext,
    ): Promise<AgentToolResult<TDetails>>;
  }

  export interface ExtensionAPI {
    logger: typeof PiLogger;
    zod: typeof zod;
    typebox: unknown;
    arktype: unknown;
    pi: unknown;

    on(event: "session_start", handler: ExtensionHandler<unknown>): void;
    on(event: "session_shutdown", handler: ExtensionHandler<unknown>): void;
    on(event: string, handler: ExtensionHandler<unknown, unknown>): void;

    registerTool<TParams extends TSchema = TSchema, TDetails = unknown>(
      tool: ToolDefinition<TParams, TDetails>,
    ): void;

    registerCommand(
      name: string,
      options: {
        description?: string;
        handler: (args: string, ctx: ExtensionContext) => Promise<void> | void;
      },
    ): void;

    /** Register or take over a provider (OMPv1 `ExtensionAPI.registerProvider`, types.ts:2407). */
    registerProvider(name: string, config: ProviderConfig): void;
    /** Remove an extension-registered provider and restore overridden built-ins (types.ts:2415). */
    unregisterProvider(name: string): void;

    appendEntry<T>(type: string, data: T): void;
    setActiveTools(tools: string[]): Promise<void>;
    getAllTools(): Array<{ name: string }>;
    getActiveTools(): string[];
  }

  // --- Provider registration (typed subset; mirrors OMPv1 packages/coding-agent/src/extensibility/extensions/types.ts
  //     `ProviderConfig` (:2433) and `ProviderModelConfig` (:2483) at can1357/oh-my-pi@c9730fdb62) ---

  export interface ProviderModelConfig {
    id: string;
    name: string;
    api?: string;
    kind?: string;
    reasoning?: boolean;
    thinking?: unknown;
    input: ("text" | "image")[];
    cost: { input: number; output: number; cacheRead: number; cacheWrite: number };
    premiumMultiplier?: number;
    contextWindow: number;
    maxContextWindow?: number;
    maxTokens: number;
    preferWebsockets?: boolean;
    headers?: Record<string, string>;
    compat?: Record<string, unknown>;
  }

  export interface ProviderConfig {
    baseUrl?: string;
    /** API key or environment variable name (never a stored secret). */
    apiKey?: string;
    api?: string;
    headers?: Record<string, string>;
    authHeader?: boolean;
    models?: ProviderModelConfig[];
    streamSimple?: (model: unknown, context: unknown, options?: unknown) => unknown;
    usage?: unknown;
    oauth?: {
      name: string;
      login(callbacks: unknown): Promise<OAuthCredentials | string>;
      refreshToken?(credentials: OAuthCredentials): Promise<OAuthCredentials>;
      getApiKey?(credentials: OAuthCredentials): string;
      modifyModels?(models: unknown[], credentials: OAuthCredentials): unknown[];
    };
    fetchDynamicModels?: (apiKey: string | undefined) => Promise<readonly ProviderModelConfig[]>;
    rules?: Record<string, unknown>;
  }

  // Re-export commonly used types
  export type { ExtensionContext, ToolDefinition, AgentToolResult, TSchema };
}

// --- Bun test globals ---
declare var describe: (name: string, fn: () => void) => void;
declare var it: (name: string, fn: () => void | Promise<void>) => void;
declare var test: (name: string, fn: () => void | Promise<void>) => void;
interface ExpectChain<T> {
  toBe(expected: T): void;
  toEqual(expected: unknown): void;
  toBeTruthy(): void;
  toBeFalsy(): void;
  toBeUndefined(): void;
  toBeNull(): void;
  toBeDefined(): void;
  toBeGreaterThan(n: number): void;
  toBeLessThan(n: number): void;
  toContain(item: unknown): void;
  toHaveLength(n: number): void;
  toThrow(): void;
  toMatch(pattern: RegExp | string): void;
  not: ExpectChain<T>;
}
declare var expect: {
  <T>(actual: T): ExpectChain<T>;
  extend(matchers: unknown): void;
  assertions(n: number): void;
};
declare var beforeEach: (fn: () => void | Promise<void>) => void;
declare var afterEach: (fn: () => void | Promise<void>) => void;
declare var beforeAll: (fn: () => void | Promise<void>) => void;
declare var afterAll: (fn: () => void | Promise<void>) => void;
