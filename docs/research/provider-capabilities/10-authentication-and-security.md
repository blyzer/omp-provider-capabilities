# Authentication and Security

## Credential Architecture

### OMPv1 Native Authentication

| Component | Location | Features |
|---|---|---|
| **Auth Broker** | `packages/ai/src/auth-broker/` | OAuth, API key rotation, credential store, refresh, policy, health checks |
| **OAuth Registry** | `packages/ai/src/registry/oauth/` | OAuth flow management, token refresh |
| **AWS Credentials** | `aws-credentials.ts` | AWS SigV4, IAM roles, instance profiles |
| **Google Auth** | `google-auth.ts` | Google OAuth, service accounts, ADC |

### Extension Credential Resolver

The extension provides a pluggable credential resolver that complements OMPv1's auth broker:

| Adapter | Location | Purpose |
|---|---|---|
| **EnvCredentialAdapter** | `packages/core/src/credentials/resolver.ts` | Environment variables |
| **OMPCredentialAdapter** | `packages/core/src/credentials/resolver.ts` | OMP stored credentials |
| **KeychainCredentialAdapter** | `packages/keychain/` | macOS Keychain via Swift |

### Credential Flow

1. Extension requests credential for provider
2. `CredentialResolver` tries all registered adapters in order:
   - Environment variables (highest priority)
   - OMP stored credentials
   - macOS Keychain (if available)
3. First successful adapter returns credentials
4. Credentials are passed to provider client

## Security Boundaries

### Trust Boundaries

| Boundary | Description | Enforcement |
|---|---|---|
| **OMP ↔ Extension** | Extension runs in OMP sandbox | ExtensionAPI permissions |
| **Extension ↔ Harness** | External harness subprocess | Sandbox isolation |
| **Harness ↔ Provider** | API calls to provider | Credential isolation |
| **Harness ↔ Filesystem** | Code execution | Path restrictions |
| **Harness ↔ Network** | External API calls | Network policy |

### Credential Isolation

1. **No credential extraction** — Extension does not extract OAuth tokens from unrelated harnesses
2. **No silent billing switch** — Extension does not swap API keys without explicit user action
3. **No credential logging** — Secrets are never logged in event streams, task metadata, or telemetry
4. **Minimal credential scope** — Each harness receives only the credentials it requires

### Sandbox Security

| Provider | Isolation Level | Path Restrictions | Command Allowlist | Env Sanitization |
|---|---|---|---|---|
| **JustBash** | In-process | ✅ Workspace-only | ✅ Configurable | ✅ Sensitive vars stripped |
| **OVNFS** | Filesystem CoW | ✅ CoW checkout | ❌ N/A | ❌ N/A |
| **Vercel** | VM isolation | ✅ VM sandbox | ❌ N/A | ✅ Clean env |
| **E2B/VibeMon** | MicroVM | ✅ VM sandbox | ❌ N/A | ✅ Clean env |
| **OMPv1 Native** | OS-level | ✅ Apfs/Btrfs/ZFS | ❌ N/A | ✅ Clean env |

### Process Security

1. **Process ownership tracking** — Each harness process is tracked by session ID
2. **Safe cancellation** — SIGINT/SIGTERM with graceful shutdown timeout
3. **Orphan detection** — Stale processes detected and cleaned up
4. **No privilege escalation** — Harnesses run with same permissions as OMP process
5. **Localhost binding** — Local servers bind to localhost by default

## Authentication Methods by Provider

| Provider | Method | Extension Support |
|---|---|---|
| **Anthropic** | API key | ✅ Env var, OMP credentials, Keychain |
| **OpenAI** | API key | ✅ Env var, OMP credentials, Keychain |
| **Google** | OAuth, API key | ✅ OMPv1 native OAuth |
| **xAI** | API key | ✅ Env var, OMP credentials, Keychain |
| **OpenRouter** | API key | ✅ Env var, OMP credentials, Keychain |
| **Cloudflare** | API token | ✅ Env var, OMP credentials, Keychain |
| **AWS Bedrock** | IAM, access keys | ✅ OMPv1 native AWS credentials |
| **Azure** | Managed identity, API key | ✅ OMPv1 native |
| **Devin** | API key (cog_ prefix) | ✅ Env var, OMP credentials |

## Keychain Integration

The macOS Keychain adapter (`@omp-provider-capabilities/keychain`) provides:
- **Swift Security.framework** — Native Keychain access
- **`security` CLI fallback** — Automatic fallback if Swift unavailable
- **Pluggable integration** — Works with core credential resolver

## Security Recommendations

1. **Use OMPv1 auth broker** for OAuth flows — do not implement separate OAuth
2. **Use extension credential resolver** for API key resolution — pluggable adapter pattern
3. **Use sandbox isolation** for harness execution — prevent filesystem/network access
4. **Redact secrets** from all logs, events, and telemetry
5. **Bind local servers** to localhost by default
6. **Track process ownership** for safe cancellation and orphan detection
