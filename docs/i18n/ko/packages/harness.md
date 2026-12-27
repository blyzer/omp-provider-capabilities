# @omp-provider-capabilities/harness

모든 하네스 어댑터의 공통 기반이 되는 라이브러리입니다. 확장이 아니므로 도구를 등록하지 않습니다. 사용하려는 에이전트의 어댑터를 설치하면 이 라이브러리는 의존성으로 함께 설치됩니다.

## 내보내는 항목

- **`HarnessDriver`**: 외부 코딩 에이전트를 제어하는 통합 인터페이스입니다.
- **`HarnessCapabilities`**, **`HarnessSession`**, **`HarnessEvent`**: 정규화된 기능, 세션, 이벤트입니다.
- **`SessionManager`**: 세션 추적, 상태 전이, 누적 사용량을 관리합니다.
- **`AcpClient`**: JSON-RPC 2.0과 stdio 기반의 ACP(Agent Client Protocol) 클라이언트입니다.
- **`JsonRpcTransport`**: JSON-RPC 2.0 전송 계층입니다.

## 사용 가능한 어댑터

- **SDK 기반**: [claude-code](claude-code.md), [codex](codex.md), [google-adk](google-adk.md), [copilot](copilot.md), [muse-code-harness](muse-code-harness.md), [opencode-harness](opencode-harness.md)
- **ACP 기반**: [grok-build](grok-build.md), [dsh](dsh.md), [kimi-code](kimi-code.md), [kiro-harness](kiro-harness.md), [kilo-code](kilo-code.md), [mistral-vibe](mistral-vibe.md)

## ACP에는 활성 stdio 연결이 필요합니다

에이전트는 OMP의 자식 프로세스로 실행됩니다. OMP가 종료되면 에이전트도 종료됩니다. 따라서 ACP 어댑터는 대화형 세션이나 IDE 및 다른 도구와의 통합에는 적합하지만, OMP가 종료된 뒤에도 계속 실행되어야 하는 백그라운드 작업이나 CI/CD에는 적합하지 않습니다.

그런 경우에는 개발사의 CLI를 직접 사용하세요.

| 프로바이더 | 모드 | 명령 |
|---|---|---|
| Grok Build | 헤드리스 | `grok -p "prompt" --output-format json` |
| Grok Build | 헤드리스 스트리밍 | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | WebSocket 서버 | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | WebSocket 릴레이 | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | 헤드리스 | `dsh --profile headless "job" --json` |
| DeepSeek | 헤드리스 재개 | `dsh --profile headless "job" --session-id <id>` |

## 설치

```sh
npm install @omp-provider-capabilities/harness
```

이 명령은 어댑터를 직접 작성할 때만 필요합니다. 이 라이브러리가 필요한 패키지는 알아서 함께 설치합니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/harness/README.md)
- [한국어 목차](../INDEX.md)
