/**
 * JSON-RPC 2.0 transport layer for stdio communication.
 *
 * Provides bidirectional JSON-RPC 2.0 messaging over Node.js streams.
 * This is the foundation for ACP and any other JSON-RPC-based protocol.
 *
 * Spec: https://www.jsonrpc.org/specification
 */

import type { Readable, Writable } from "node:stream";
import { EventEmitter } from "node:events";
import { StringDecoder } from "node:string_decoder";

// ============================================================================
// JSON-RPC 2.0 Types
// ============================================================================

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id: number | string;
  method: string;
  params?: unknown;
}

export interface JsonRpcNotification {
  jsonrpc: "2.0";
  method: string;
  params?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: number | string;
  result?: unknown;
  error?: JsonRpcError;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

// Standard JSON-RPC error codes
export const JsonRpcErrorCode = {
  ParseError: -32700,
  InvalidRequest: -32600,
  MethodNotFound: -32601,
  InvalidParams: -32602,
  InternalError: -32603,
} as const;

/** A request that failed. `code` is the JSON-RPC error code. */
export class JsonRpcRequestError extends Error {
  readonly code: number;
  readonly data?: unknown;

  constructor({ code, message, data }: JsonRpcError) {
    super(message);
    this.name = "JsonRpcRequestError";
    this.code = code;
    this.data = data;
  }
}

// ============================================================================
// Pending Request Tracker
// ============================================================================

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timeout?: NodeJS.Timeout;
}

// ============================================================================
// JSON-RPC Transport
// ============================================================================

/**
 * JSON-RPC 2.0 client transport over stdio streams.
 *
 * Handles message framing (newline-delimited JSON), request/response matching,
 * notifications, and backpressure.
 */
export class JsonRpcTransport extends EventEmitter {
  private _requests = new Map<number | string, PendingRequest>();
  private _requestId = 0;
  private _readBuffer = "";
  private _decoder = new StringDecoder("utf8");
  private _closed = false;
  private _readStream: Readable;
  private _writeStream: Writable;
  private _dataListenerWithChunk: (chunk: Buffer) => void;
  private _endListener: () => void;
  private _errorListener: (err: Error) => void;

  /** Maximum time to wait for a response (ms). 0 = no timeout. */
  readonly requestTimeout: number;

  /** Maximum message size in bytes. Prevents DoS via huge messages. */
  readonly maxMessageSize: number;

  constructor(options: {
    readStream: Readable;
    writeStream: Writable;
    requestTimeout?: number;
    maxMessageSize?: number;
  }) {
    super();
    this._readStream = options.readStream;
    this._writeStream = options.writeStream;
    this.requestTimeout = options.requestTimeout ?? 30_000;
    this.maxMessageSize = options.maxMessageSize ?? 10 * 1024 * 1024; // 10MB

    // Set up listeners
    this._dataListenerWithChunk = (chunk: Buffer) => this._onDataChunk(chunk);
    this._endListener = () => this._onEnd();
    this._errorListener = (err) => this._onError(err);

    this._readStream.on("data", this._dataListenerWithChunk);
    this._readStream.on("end", this._endListener);
    this._readStream.on("error", this._errorListener);
    // Kept after close(): writing to a process that has exited fails later.
    this._writeStream.on("error", (err) => {
      if (!this._closed) this._onError(err);
    });
  }

  /**
   * Send a request and wait for the response.
   * @param method The JSON-RPC method name
   * @param params Optional parameters
   * @param timeout Maximum wait in ms, instead of `requestTimeout`. 0 = no timeout.
   * @returns Promise resolving to the response result
   */
  async request(method: string, params?: unknown, timeout = this.requestTimeout): Promise<unknown> {
    if (this._closed) {
      throw new Error("Transport is closed");
    }

    const id = ++this._requestId;
    const message: JsonRpcRequest = {
      jsonrpc: "2.0",
      id,
      method,
      params,
    };

    return new Promise((resolve, reject) => {
      const pending: PendingRequest = { resolve, reject };

      if (timeout > 0) {
        pending.timeout = setTimeout(() => {
          this._requests.delete(id);
          reject(new JsonRpcRequestError({
            code: JsonRpcErrorCode.InternalError,
            message: `Request timeout after ${timeout}ms`,
          }));
        }, timeout);
      }

      this._requests.set(id, pending);
      this._send(message);
    });
  }

  /**
   * Send a notification (no response expected).
   * @param method The JSON-RPC method name
   * @param params Optional parameters
   */
  notify(method: string, params?: unknown): void {
    if (this._closed) {
      throw new Error("Transport is closed");
    }

    const message: JsonRpcNotification = {
      jsonrpc: "2.0",
      method,
      params,
    };
    this._send(message);
  }

  /**
   * Send a response to a request.
   * @param id The request ID to respond to
   * @param result The response result
   */
  respond(id: number | string, result: unknown): void {
    if (this._closed) {
      throw new Error("Transport is closed");
    }

    const message: JsonRpcResponse = {
      jsonrpc: "2.0",
      id,
      result,
    };
    this._send(message);
  }

  /**
   * Send an error response to a request.
   * @param id The request ID to respond to
   * @param error The error object
   */
  error(id: number | string, error: JsonRpcError): void {
    if (this._closed) {
      throw new Error("Transport is closed");
    }

    const message: JsonRpcResponse = {
      jsonrpc: "2.0",
      id,
      error,
    };
    this._send(message);
  }

  /**
   * Close the transport and clean up resources.
   */
  close(): void {
    if (this._closed) return;
    this._closed = true;

    // Remove listeners
    this._readStream.off("data", this._dataListenerWithChunk);
    this._readStream.off("end", this._endListener);
    this._readStream.off("error", this._errorListener);

    // Reject all pending requests
    for (const [id, pending] of this._requests) {
      if (pending.timeout) clearTimeout(pending.timeout);
      pending.reject(new JsonRpcRequestError({
        code: JsonRpcErrorCode.InternalError,
        message: "Transport closed",
      }));
      this._requests.delete(id);
    }

    this.emit("close");
  }

  /** Check if the transport is closed. */
  get closed(): boolean {
    return this._closed;
  }

  // ============================================================================
  // Internal Methods
  // ============================================================================

  private _send(message: unknown): void {
    const line = JSON.stringify(message) + "\n";
    if (!this._writeStream.write(line)) {
      // Backpressure: wait for drain
      this._waitForDrain();
    }
  }

  private _waitForDrain(): Promise<void> {
    return new Promise((resolve) => {
      if (this._writeStream.writableNeedDrain) {
        this._writeStream.once("drain", resolve);
      } else {
        resolve();
      }
    });
  }

  private _onDataChunk(chunk: Buffer): void {
    // A character can be split between two chunks.
    this._readBuffer += this._decoder.write(chunk);
    this._processBuffer();
  }

  private _processBuffer(): void {
    // Process complete lines
    let newlineIndex;
    while ((newlineIndex = this._readBuffer.indexOf("\n")) !== -1) {
      const line = this._readBuffer.slice(0, newlineIndex);
      this._readBuffer = this._readBuffer.slice(newlineIndex + 1);

      if (line.trim().length === 0) continue;

      // Check message size
      if (line.length > this.maxMessageSize) {
        this.emit("error", new Error(`Message exceeds max size: ${line.length} bytes`));
        continue;
      }

      this._handleMessage(line);
    }
  }

  private _handleMessage(line: string): void {
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch (err) {
      this.emit("error", new Error(`Invalid JSON: ${line.slice(0, 100)}`));
      return;
    }

    if (!message || typeof message !== "object") {
      this.emit("error", new Error("Invalid JSON-RPC message"));
      return;
    }

    const msg = message as Record<string, unknown>;

    if (msg.jsonrpc !== "2.0") {
      this.emit("error", new Error("Invalid JSON-RPC version"));
      return;
    }

    // Response to a pending request
    if ("result" in msg || "error" in msg) {
      const id = msg.id as number | string;
      const pending = this._requests.get(id);
      if (pending) {
        if (pending.timeout) clearTimeout(pending.timeout);
        this._requests.delete(id);

        if ("error" in msg && msg.error) {
          pending.reject(new JsonRpcRequestError(msg.error as JsonRpcError));
        } else {
          pending.resolve(msg.result);
        }
      }
      return;
    }

    // Notification or request
    if ("method" in msg) {
      const method = msg.method as string;
      const params = msg.params;

      if ("id" in msg) {
        // Request — emit for handler to process and respond
        this.emit("request", {
          method,
          params,
          id: msg.id as number | string,
        });
      } else {
        // Notification
        this.emit("notification", { method, params });
      }
    }
  }

  private _onEnd(): void {
    this.close();
  }

  private _onError(err: Error): void {
    this.emit("error", err);
    this.close();
  }
}
