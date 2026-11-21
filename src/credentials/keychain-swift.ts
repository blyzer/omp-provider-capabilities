/**
 * Native Apple Keychain access using Swift via a compiled helper.
 *
 * Instead of spawning the `security` CLI, this module compiles a small Swift
 * program at runtime that uses the Security.framework (macOS native API) to
 * read passwords from the Keychain. This is more reliable, faster, and
 * doesn't require the `security` CLI to be available.
 *
 * The Swift helper is compiled once and cached. Subsequent calls reuse the
 * compiled binary.
 *
 * Fallback: If Swift compilation fails (e.g., not on macOS), falls back to
 * the `security` CLI approach.
 */

import { spawn } from "child_process";
import { mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

/** Swift source code for Keychain password retrieval */
const SWIFT_KEYCHAIN_SOURCE = `
import Foundation
import Security

// Usage: keychain-helper get <service> [<account>]
let args = CommandLine.arguments
guard args.count >= 3 else {
    print("Usage: keychain-helper get <service> [<account>]", to: &stderr)
    exit(1)
}

let command = args[1]
let service = args[2]

if command == "get" {
    var account: String? = nil
    if args.count >= 4 {
        account = args[3]
    }

    var query: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword,
        kSecAttrService: service as CFString,
        kSecReturnAttributes: true,
        kSecReturnData: true,
    ]

    if let acc = account {
        query[kSecAttrAccount] = acc as CFString
    }

    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)

    if status == errSecSuccess {
        if let dict = item as? [String: Any] {
            if let data = dict[kSecValueData as String] as? Data,
               let password = String(data: data, encoding: .utf8) {
                // Output only the password to stdout
                print(password)
                exit(0)
            }
        }
        exit(1)
    } else if status == errSecItemNotFound {
        exit(26) // Match security CLI exit code for "not found"
    } else {
        print("Keychain error: \\(status)", to: &stderr)
        exit(1)
    }
} else if command == "check" {
    // Check if a key exists without returning the value
    var account: String? = nil
    if args.count >= 4 {
        account = args[3]
    }

    var query: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword,
        kSecAttrService: service as CFString,
        kSecReturnAttributes: true,
    ]

    if let acc = account {
        query[kSecAttrAccount] = acc as CFString
    }

    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)

    if status == errSecSuccess {
        exit(0) // Found
    } else if status == errSecItemNotFound {
        exit(26) // Not found
    } else {
        exit(1) // Error
    }
} else {
    print("Unknown command: \\(command)", to: &stderr)
    exit(1)
}
`;

// Cache directory for compiled Swift binary
const CACHE_DIR = join(tmpdir(), "junie-keychain-helper");
const SWIFT_SOURCE_FILE = join(CACHE_DIR, "keychain_helper.swift");
const COMPILED_BINARY = join(CACHE_DIR, "keychain-helper");

/**
 * Ensure the Swift helper is compiled and available.
 * Returns the path to the compiled binary, or null if compilation failed.
 */
async function ensureCompiled(): Promise<string | null> {
  // Check if already compiled
  if (existsSync(COMPILED_BINARY)) {
    return COMPILED_BINARY;
  }

  try {
    // Create cache directory
    mkdirSync(CACHE_DIR, { recursive: true });

    // Write Swift source
    writeFileSync(SWIFT_SOURCE_FILE, SWIFT_KEYCHAIN_SOURCE);

    // Compile the Swift program
    await compileSwift();

    // Verify the binary exists
    if (existsSync(COMPILED_BINARY)) {
      return COMPILED_BINARY;
    }
  } catch {
    // Compilation failed — will fall back to security CLI
  }

  return null;
}

/**
 * Compile the Swift source code into a standalone binary.
 */
function compileSwift(): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("swiftc", [
      SWIFT_SOURCE_FILE,
      "-o",
      COMPILED_BINARY,
      "-O",
      "-whole-module-optimization",
    ]);

    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Swift compilation failed: ${stderr}`));
      }
    });

    child.on("error", (err) => {
      reject(err);
    });
  });
}

/**
 * Execute the Keychain helper with the given arguments.
 */
function executeHelper(
  binaryPath: string,
  command: string,
  service: string,
  account?: string,
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const args = [command, service];
    if (account) args.push(account);

    const child = spawn(binaryPath, args);

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => {
      resolve({ exitCode: code || 1, stdout: stdout.trim(), stderr: stderr.trim() });
    });

    child.on("error", () => {
      resolve({ exitCode: 1, stdout: "", stderr: "Failed to execute helper" });
    });
  });
}

/**
 * Fallback to the `security` CLI if Swift compilation is not available.
 */
async function checkKeychainFallback(service: string, account?: string): Promise<boolean> {
  try {
    const args = ["find-generic-password", "-s", service, "-w"];
    if (account) args.push("-a", account);

    return new Promise((resolve) => {
      const child = spawn("security", args);
      child.on("close", (code) => {
        resolve(code === 0);
      });
      child.on("error", () => resolve(false));
    });
  } catch {
    return false;
  }
}

async function getPasswordFallback(service: string, account?: string): Promise<string | null> {
  try {
    const args = ["find-generic-password", "-s", service, "-w"];
    if (account) args.push("-a", account);

    return new Promise((resolve) => {
      const child = spawn("security", args);
      let stdout = "";
      child.stdout.on("data", (chunk: Buffer) => {
        stdout += chunk.toString();
      });
      child.on("close", (code) => {
        resolve(code === 0 ? stdout.trim() : null);
      });
      child.on("error", () => resolve(null));
    });
  } catch {
    return null;
  }
}

/**
 * Check if a password exists in the Keychain for the given service.
 * Uses native Swift Keychain API, falling back to `security` CLI.
 */
export async function checkKeychain(service: string, account?: string): Promise<boolean> {
  const binary = await ensureCompiled();

  if (binary) {
    const result = await executeHelper(binary, "check", service, account);
    return result.exitCode === 0;
  }

  // Fallback to security CLI
  return checkKeychainFallback(service, account);
}

/**
 * Get a password from the Keychain for the given service.
 * Uses native Swift Keychain API, falling back to `security` CLI.
 * Returns null if not found or on error.
 */
export async function getPasswordFromKeychain(
  service: string,
  account?: string,
): Promise<string | null> {
  const binary = await ensureCompiled();

  if (binary) {
    const result = await executeHelper(binary, "get", service, account);
    if (result.exitCode === 0) {
      return result.stdout || null;
    }
    return null;
  }

  // Fallback to security CLI
  return getPasswordFallback(service, account);
}

/**
 * Clean up the compiled Swift binary and source.
 * Call this during extension shutdown if desired.
 */
export function cleanupKeychainHelper(): void {
  try {
    if (existsSync(COMPILED_BINARY)) {
      rmSync(COMPILED_BINARY);
    }
    if (existsSync(SWIFT_SOURCE_FILE)) {
      rmSync(SWIFT_SOURCE_FILE);
    }
    // Don't remove the directory — other sessions may reuse it
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Check if the Swift Keychain helper is available (compiled or compilable).
 */
export async function isSwiftKeychainAvailable(): Promise<boolean> {
  // Check if we're on macOS
  const { platform } = await import("os");
  if (platform() !== "darwin") return false;

  // Check if swiftc is available
  try {
    const result = await new Promise<boolean>((resolve) => {
      const child = spawn("swiftc", ["-version"]);
      child.on("close", (code) => resolve(code === 0));
      child.on("error", () => resolve(false));
    });
    return result;
  } catch {
    return false;
  }
}
