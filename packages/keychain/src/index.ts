/**
 * macOS Keychain credential adapter.
 *
 * Uses Swift Security.framework (compiled at runtime) to read API keys
 * from the macOS Keychain, with fallback to the `security` CLI.
 *
 * Keychain service names for each provider:
 * - anthropic: anthropic-api-key
 * - openai: openai-api-key
 * - gemini: google-api-key
 * - groq: groq-api-key
 * - xai: xai-api-key
 * - openrouter: openrouter-api-key
 * - mistral: mistral-api-key
 * - together: together-api-key
 * - fireworks: fireworks-api-key
 */

import { spawn } from "child_process";
import { mkdirSync, writeFileSync, existsSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import type { CredentialAdapter, ResolvedCredential } from "@omp-provider-capabilities/core";

const KEYCHAIN_SERVICES: Record<string, string> = {
  anthropic: "anthropic-api-key",
  openai: "openai-api-key",
  gemini: "google-api-key",
  groq: "groq-api-key",
  xai: "xai-api-key",
  openrouter: "openrouter-api-key",
  mistral: "mistral-api-key",
  together: "together-api-key",
  fireworks: "fireworks-api-key",
};

// Swift Keychain helper source
const SWIFT_KEYCHAIN_SOURCE = `
import Foundation
import Security

let args = CommandLine.arguments
guard args.count >= 3 else {
    print("Usage: keychain-helper get|check <service> [<account>]", to: &stderr)
    exit(1)
}

let command = args[1]
let service = args[2]
let account: String? = args.count >= 4 ? args[3] : nil

var query: [CFString: Any] = [
    kSecClass: kSecClassGenericPassword,
    kSecAttrService: service as CFString,
    kSecReturnAttributes: true,
    kSecReturnData: command == "get",
]
if let acc = account { query[kSecAttrAccount] = acc as CFString }

var item: CFTypeRef?
let status = SecItemCopyMatching(query as CFDictionary, &item)

if status == errSecSuccess {
    if command == "get", let dict = item as? [String: Any],
       let data = dict[kSecValueData as String] as? Data,
       let password = String(data: data, encoding: .utf8) {
        print(password)
    }
    exit(0)
} else if status == errSecItemNotFound {
    exit(26)
} else {
    print("Keychain error: \\(status)", to: &stderr)
    exit(1)
}
`;

const CACHE_DIR = join(tmpdir(), "junie-keychain-helper");
const SWIFT_SOURCE_FILE = join(CACHE_DIR, "keychain_helper.swift");
const COMPILED_BINARY = join(CACHE_DIR, "keychain-helper");

let compiledBinary: string | null = null;

async function ensureCompiled(): Promise<string | null> {
  if (compiledBinary && existsSync(compiledBinary)) return compiledBinary;
  if (existsSync(COMPILED_BINARY)) {
    compiledBinary = COMPILED_BINARY;
    return compiledBinary;
  }

  try {
    mkdirSync(CACHE_DIR, { recursive: true });
    writeFileSync(SWIFT_SOURCE_FILE, SWIFT_KEYCHAIN_SOURCE);

    await new Promise<void>((resolve, reject) => {
      const child = spawn("swiftc", [SWIFT_SOURCE_FILE, "-o", COMPILED_BINARY, "-O"]);
      let stderr = "";
      child.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString(); });
      child.on("close", (code) => {
        code === 0 ? resolve() : reject(new Error(stderr));
      });
      child.on("error", reject);
    });

    if (existsSync(COMPILED_BINARY)) {
      compiledBinary = COMPILED_BINARY;
      return compiledBinary;
    }
  } catch {
    // Fall back to security CLI
  }
  return null;
}

function executeHelper(binaryPath: string, command: string, service: string): Promise<{ exitCode: number; stdout: string }> {
  return new Promise((resolve) => {
    const child = spawn(binaryPath, [command, service]);
    let stdout = "";
    child.stdout.on("data", (chunk: Buffer) => { stdout += chunk.toString(); });
    child.on("close", (code) => {
      resolve({ exitCode: code || 1, stdout: stdout.trim() });
    });
    child.on("error", () => {
      resolve({ exitCode: 1, stdout: "" });
    });
  });
}

async function checkKeychainFallback(service: string): Promise<boolean> {
  try {
    return new Promise((resolve) => {
      const child = spawn("security", ["find-generic-password", "-s", service, "-w"]);
      child.on("close", (code) => resolve(code === 0));
      child.on("error", () => resolve(false));
    });
  } catch {
    return false;
  }
}

async function getPasswordFallback(service: string): Promise<string | null> {
  try {
    return new Promise((resolve) => {
      const child = spawn("security", ["find-generic-password", "-s", service, "-w"]);
      let stdout = "";
      child.stdout.on("data", (chunk: Buffer) => { stdout += chunk.toString(); });
      child.on("close", (code) => resolve(code === 0 ? stdout.trim() : null));
      child.on("error", () => resolve(null));
    });
  } catch {
    return null;
  }
}

async function checkKeychain(service: string): Promise<boolean> {
  const binary = await ensureCompiled();
  if (binary) {
    const result = await executeHelper(binary, "check", service);
    return result.exitCode === 0;
  }
  return checkKeychainFallback(service);
}

async function getPasswordFromKeychain(service: string): Promise<string | null> {
  const binary = await ensureCompiled();
  if (binary) {
    const result = await executeHelper(binary, "get", service);
    return result.exitCode === 0 ? result.stdout || null : null;
  }
  return getPasswordFallback(service);
}

/**
 * Keychain credential adapter for the core CredentialResolver.
 */
export class KeychainCredentialAdapter implements CredentialAdapter {
  name = "keychain";
  private cache: Map<string, boolean> = new Map();

  async resolve(provider: string): Promise<ResolvedCredential | null> {
    const service = KEYCHAIN_SERVICES[provider.toLowerCase()];
    if (!service) return null;

    const cached = this.cache.get(service);
    const hasKey = cached !== undefined ? cached : await checkKeychain(service);
    if (cached === undefined) this.cache.set(service, hasKey);

    if (!hasKey) return null;

    return {
      provider,
      source: `keychain:${service}`,
      hasKey: true,
      isOAuth: false,
      eligibleForInteractive: true,
      eligibleForBatch: true,
      eligibleForDirectHttp: true,
    };
  }

  async getApiKey(provider: string): Promise<string | null> {
    const service = KEYCHAIN_SERVICES[provider.toLowerCase()];
    if (!service) return null;
    return getPasswordFromKeychain(service);
  }
}

/** Clean up compiled Swift binary. */
export function cleanupKeychainHelper(): void {
  try {
    if (existsSync(COMPILED_BINARY)) rmSync(COMPILED_BINARY);
    if (existsSync(SWIFT_SOURCE_FILE)) rmSync(SWIFT_SOURCE_FILE);
  } catch {
    // Ignore cleanup errors
  }
}
