# RFC A: Unified Extension Configuration and Credential Resolution

**Status:** Proposed
**Date:** 2026-11-21
**Author:** Junie (OMP Provider Capabilities Extension)
**Depends on:** None (independent of RFC B)

## 1. Motivation

The `omp-provider-capabilities` extension was designed to support multi-provider batch execution, beta features, and credential resolution. During implementation, four critical gaps in the OMPv1 extension API were identified that prevent a safe, user-friendly implementation:

1. **No settings schema registration** — Extensions cannot declare typed configuration fields that appear in OMP's native `/settings` UI. Users must manually edit config files or rely on extension-local mechanisms.
2. **No credential profile system** — Extensions cannot define named credential sources (e.g., "batch-api-key", "keychain-anthropic") that users can select from. The extension must hardcode environment variable names or read OMP's internal credential stores.
3. **No Keychain API** — Extensions cannot securely access the macOS Keychain (or equivalent on other platforms) to store and retrieve API keys. This forces extensions to either skip Keychain support or use unsafe workarounds.
4. **No settings change notifications** — Extensions cannot react to settings changes in real-time. Configuration changes require a full session restart.

These gaps force the extension to use workarounds:
- Direct `process.env` reads for credentials
- `ctx.modelRegistry` inspection for OMP-stored credentials
- JSON file-based batch state storage
- No Keychain integration at all

## 2. Goals

1. Enable extensions to register typed settings schemas that integrate with OMP's `/settings` UI.
2. Provide a credential profile system for named, user-selectable credential sources.
3. Expose a secure Keychain API for extensions to store and retrieve secrets.
4. Support real-time settings change notifications to extensions.
5. Maintain backward compatibility with existing extensions and configuration.
6. Never expose raw secrets in logs, error messages, or extension settings.

## 3. Non-Goals

1. Replacing OMP's existing authentication system.
2. Introducing a new credential vault or secrets manager.
3. Supporting OAuth flows from extensions (use OMP's existing OAuth).
4. Cross-platform credential synchronization.
5. Encrypting extension-local storage (use OS Keychain for that).

## 4. Design

### 4.1. Extension Settings Schema Registration

Add to `ExtensionAPI`:

```typescript
interface ExtensionFieldSchema {
  key: string;
  label: string;
  type: "string" | "boolean" | "number" | "enum" | "password";
  default?: unknown;
  enumValues?: string[];
  sensitive?: boolean;        // If true, value is masked in UI and logs
  description?: string;
  group?: string;             // Optional grouping within the schema
  validation?: (value: unknown) => string | null;  // Returns error message or null
}

interface ExtensionSettingsSchema {
  id: string;                 // Unique extension identifier, e.g., "omp-provider-capabilities"
  name: string;               // Display name
  fields: ExtensionFieldSchema[];
}

// On ExtensionAPI:
registerSettings(schema: ExtensionSettingsSchema): void;
getSetting(key: string, fallback?: unknown): unknown;
getSettings(prefix?: string): Record<string, unknown>;
onSettingsChanged(handler: (changes: Record<string, unknown>) => void): () => void;
```

**Design decisions:**
- `sensitive: true` fields are masked in the UI and never logged.
- `validation` functions run on settings change and on extension load.
- Settings are stored in OMP's existing config system (global + project-level).
- `onSettingsChanged` returns an unsubscribe function.

### 4.2. Credential Profile System

Add to `ExtensionAPI`:

```typescript
interface CredentialProfile {
  id: string;                 // Unique identifier
  name: string;               // Display name
  provider: string;           // Provider identity (e.g., "anthropic", "openai")
  source: "environment" | "keychain" | "stored" | "file" | "omp-auth";
  reference: string;          // Env var name, keychain service, file path, or OMP auth ID
  description?: string;
}

interface ResolvedCredential {
  token: string;              // The resolved secret (never logged)
  source: string;             // Which source resolved it
  expiresAt?: number;         // Optional expiration timestamp
  eligibleForBatch?: boolean; // Whether this credential can be used for batch APIs
}

// On ExtensionAPI:
listCredentialProfiles(): CredentialProfile[];
registerCredentialProfile(profile: CredentialProfile): void;
resolveCredential(profileId: string): Promise<ResolvedCredential>;
onCredentialChanged(handler: (profileId: string) => void): () => void;
```

**Design decisions:**
- Credential profiles are references, not secrets. They point to where the secret lives.
- `resolveCredential()` returns the actual secret only to the requesting extension.
- `eligibleForBatch` distinguishes subscription OAuth from API-key credentials.
- Profiles can be defined by extensions or by users in config.

### 4.3. Keychain Access

Add a secure keychain API to `ExtensionAPI`:

```typescript
interface KeychainAPI {
  getPassword(service: string, account: string): Promise<string | null>;
  setPassword(service: string, account: string, password: string): Promise<void>;
  deletePassword(service: string, account: string): Promise<void>;
  updatePassword(service: string, account: string, oldPassword: string, newPassword: string): Promise<void>;
}

// On ExtensionAPI:
keychain: KeychainAPI;
```

**Design decisions:**
- The Keychain API is a thin wrapper around the OS keychain (macOS Keychain, Windows Credential Manager, Linux libsecret).
- Extensions use `service` to namespace their entries (e.g., "oh-my-pi-anthropic-batch").
- `account` distinguishes multiple credentials per service.
- The API is synchronous in design but async in implementation to support platform-specific I/O.

### 4.4. Settings Precedence

Settings follow OMP's existing precedence model:

1. **Extension defaults** — Defined in `registerSettings()`.
2. **Global config** — User-level `~/.omp/config.json`.
3. **Project config** — Project-level `.omp/config.json`.
4. **Environment variables** — `OMP_`-prefixed env vars override config.
5. **CLI flags** — Command-line flags have highest precedence.

Sensitive fields (API keys) should never be stored in project config files that may be committed to version control.

### 4.5. Settings Storage

Settings are stored in OMP's existing configuration system:

```
~/.omp/config.json          # Global settings
.project/.omp/config.json   # Project settings
```

Extension settings are namespaced by the extension ID:

```json
{
  "extensions": {
    "omp-provider-capabilities": {
      "batch.enabled": true,
      "batch.max-concurrent": 3,
      "credential.source": "environment",
      "credential.api-key": "***"  // Masked if sensitive: true
    }
  }
}
```

## 5. Security Considerations

1. **Secret masking** — Fields marked `sensitive: true` are masked in all UI surfaces, logs, and error messages. The raw value is only available through `getSetting()` at runtime.
2. **No plaintext storage** — API keys should be stored in the OS Keychain, not in config files. Config files store references (credential profiles), not secrets.
3. **Keychain permissions** — Extensions must explicitly request Keychain access. The native layer enforces per-extension Keychain namespaces.
4. **Credential resolution audit** — Every `resolveCredential()` call is logged (without the secret) for audit purposes.
5. **OAuth distinction** — The API must clearly distinguish between OAuth subscription credentials and API-key credentials. Batch APIs require API-key credentials.

## 6. Backward Compatibility

1. **Additive APIs** — All new methods are added to `ExtensionAPI`. Existing extensions that don't call these methods are unaffected.
2. **Config migration** — Existing config files continue to work. New extension settings are added under the `extensions` namespace.
3. **Environment variable fallback** — Extensions that read `process.env` directly continue to work. The credential profile system is opt-in.
4. **Keychain optional** — Extensions on platforms without Keychain support receive a no-op `KeychainAPI` that returns `null` for all operations.

## 7. Testing Strategy

1. **Unit tests** — Test schema validation, credential resolution, and settings precedence.
2. **Integration tests** — Test settings persistence, change notifications, and Keychain operations (with mocked Keychain).
3. **Security tests** — Verify secrets are never logged, never appear in error messages, and are properly masked.
4. **Migration tests** — Verify existing config files continue to work after migration.

## 8. Rollout Plan

1. **Phase 1** — Implement settings schema registration and `getSetting()`/`onSettingsChanged()`.
2. **Phase 2** — Implement credential profile system and `resolveCredential()`.
3. **Phase 3** — Implement Keychain API with macOS support.
4. **Phase 4** — Extend Keychain API to Windows and Linux.

## 9. Alternatives Considered

1. **Extension-local config files** — Rejected because it fragments configuration and prevents native UI integration.
2. **Full secrets manager** — Rejected as out of scope; OMP should leverage OS Keychain, not build a vault.
3. **Schema-less settings** — Rejected because typed schemas enable validation, defaults, and UI generation.

## 10. Open Questions

1. Should credential profiles be stored globally or per-project?
2. Should extensions be able to define cross-extension credential sharing?
3. How should Keychain access be permissioned — auto-approve or require user consent?

## 11. Related

- OMP issue #12990: Extension settings integration
- OMP issue #4677: Credential management
- RFC B: Native Batch API (independent, may use credential profiles)