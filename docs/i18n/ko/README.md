# OMP Provider Capabilities

OMPv1용 **OMP 외부 에이전트** 모음입니다. 개발사의 공식 SDK/ACP를 사용하는 하네스, 프로바이더의 **배치** API, 개발사가 제공하는 **서버 측 도구**(Anthropic Advisor Tool, OpenAI/xAI/Mistral 호스팅 도구 등)를 제공합니다. Watchdog Advisor, web_search, 인증, 카탈로그, Antigravity, 채팅 프롬프트 캐시처럼 OMPv1이 네이티브로 지원하는 기능이 있으면 그쪽을 우선합니다. 이 판단은 **프로바이더마다 개별적으로** 내리며, 그 내용은 [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md)에 정리되어 있습니다.

**저장소 내 패키지 31개** · **설치 가능한 권장 확장 20개** · **core + harness 라이브러리** · **`bun test`로 테스트**

## 패키지

### 핵심 인프라

| 패키지 | 설명 |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | 공용 인프라: 배치 상태 머신, 영속화, 적격성 평가, 기능 레지스트리, 공식 MCP SDK, 설정 자동 탐색 |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | 하네스 공용 인프라: 드라이버 계약, 타입, 세션 관리, ACP 프로토콜 클라이언트, JSON-RPC 전송 계층 |

### 프로바이더 패키지 (17개)

| 패키지 | 설명 |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: 배치, Advisor Tool / Tool Search / Programmatic Tools(직접 HTTP 호출), Agent SDK 래퍼 |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: 배치 API, 서버 측 도구, Agent SDK 래퍼 |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: 배치 API, 에이전트형 도구, Agent SDK 래퍼 |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: 배치 API, 서버 측 도구, Agent SDK 래퍼 |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: 배치 API(OpenAI 호환), Agent SDK 래퍼 |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: 배치 API(OpenAI 호환), Agent SDK 래퍼 |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: 배치 API, Agents API, Agent SDK 래퍼 |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: 비동기 배치(큐 기반), Agent SDK 래퍼 |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | 계정이 필요 없는 무료 모델(Kilo 무료 모델, AI Horde). 직접 켜기 전까지는 모두 꺼져 있습니다 |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **권장 대상 아님** — OMPv1이 이미 카탈로그와 스트리밍을 지원합니다. [native-first 문서](../../research/provider-capabilities/19-native-first-cutover.md)를 참고하세요 |

### 하네스 어댑터 (12개)

하네스 어댑터는 각각 독립적으로 설치할 수 있으며 OMP 도구를 자동으로 등록합니다. 필요한 것만 설치하세요.

권장 하네스 패키지는 모두 OMP 도구 세 개를 등록합니다.
- **`*_spawn`** — 새 세션을 시작합니다
- **`*_status`** — 세션 상태를 확인하고, 완료되면 에이전트의 답변을 가져옵니다
- **`*_cancel`** — 실행 중인 세션을 취소합니다

| 패키지 | SDK/프로토콜 | OMP 도구 |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | 공용 ACP 클라이언트 | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | 공용 ACP 클라이언트 | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | 공용 ACP 클라이언트 | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | 공용 ACP 클라이언트 | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | 공용 ACP 클라이언트 | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

Antigravity는 OMPv1이 네이티브로 지원하므로 여기에는 패키지가 없습니다.

## OMPv1에 설치하기

각 패키지는 독립적인 OMPv1 확장입니다. 필요한 것만 설치하세요.

```bash
# 프로바이더 패키지 설치 (배치 API + 서버 측 도구)
omp plugin install @omp-provider-capabilities/anthropic

# 하네스 어댑터 설치 (독립 패키지)
omp plugin install @omp-provider-capabilities/claude-code

# GitHub 마켓플레이스 카탈로그에서 설치
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# 로컬 체크아웃 연결
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# 또는 로컬 개발용으로 설치 가능한 모든 패키지의 심볼릭 링크 생성
bash scripts/install.sh user

# 소스에서 바로 로드 (1회 실행)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core`와 `harness`는 **라이브러리**이며 확장 팩토리가 없습니다. 이 라이브러리에 의존하는 프로바이더 패키지나 어댑터 패키지를 설치하세요.

### OMPv1이 확장을 찾는 방법

OMPv1은 확장 디렉터리에서 다음을 찾습니다.
1. `omp.extensions` 매니페스트가 있는 `package.json` → 선언된 항목을 사용합니다
2. `index.ts` 또는 `index.js` → 진입점으로 로드합니다

`packages/`의 각 패키지는 OMP가 개별적으로 로드하는 독립 확장입니다.

### 설치 확인

설치한 뒤 확장이 로드되었는지 확인하세요.

```
/extensions
```

`omp-provider-capabilities` 패키지의 항목이 표시되어야 합니다.

## 시스템 요구 사항

- **OMPv1** — 확장은 OMPv1의 확장 런타임 안에서 실행됩니다
- **Node.js 20+** 또는 **Bun** — 개발과 빌드에 필요합니다
- **TypeScript 5.6+** — 타입 검사에 필요합니다

## 핵심 기능

### 배치 실행

프로바이더의 배치 API에 요청을 제출하고, 진행 상태를 조회하고, 결과를 가져옵니다(비용 최대 50% 절감).

| 프로바이더 | 패키지 | 할인 | 프로토콜 |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | JSONL 파일, xAI 배치 API |
| OpenRouter | `openrouter` | 보통 50% | 인라인 요청, OpenRouter 배치 API |
| Qwen | `qwen` | 50% | OpenAI 호환 배치 |
| Together AI | `together` | 채팅 모델은 할인 없음 | JSONL 파일, Together 배치 API |
| Mistral | `mistral` | 50% | JSONL 파일, 배치 작업 API |
| Cloudflare | `cloudflare` | 해당 없음 | 큐 기반 비동기 |

각 패키지는 도구 두 개를 등록합니다.

- `<provider>_batch_submit`은 요청을 보내고 작업 ID를 반환합니다. Anthropic과 xAI를 제외한 모든 프로바이더는 배치 하나에 모델 하나만 실행합니다.
- `<provider>_batch_job`은 `action`으로 `list`, `status`, `results`, `cancel` 중 하나를 받습니다. 취소되거나 만료된 배치라도 프로바이더가 부분 결과를 반환하면 그 결과는 유지됩니다. OpenRouter는 OpenAI가 실행한 경우가 아니면 취소된 배치의 결과를 반환하지 않습니다.

작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일은 버전 관리에 포함하지 마세요.

모든 배치 클라이언트는 `core`의 상태 머신, 내구성 있는 JSON 영속화, 적격성 평가기를 공유합니다.

### 개발사 SDK / ACP 하네스

하네스 어댑터는 **개발사의 공식 SDK 또는 ACP CLI**를 감쌉니다. OMPv1의 채팅 프로바이더를 대체하지 않습니다.

| 개발사 | 공식 인터페이스 | 하네스 패키지 |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | 개발사 ACP CLI | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **OMPv1 네이티브**(이 저장소에 없음) | — |

SDK를 사용하는 하네스에서는 해당하는 경우 SDK가 선택적 peer 의존성입니다.

### ACP 프로토콜 어댑터

`harness` 패키지는 공용 ACP(Agent Client Protocol) 클라이언트를 제공합니다. ACP 기반 하네스는 각각 별도의 패키지입니다.

| 하네스 패키지 | 명령 | 프로토콜 |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP에는 활성 stdio 연결이 필요합니다. IDE나 도구와 통합하기 위한 것이며, OMP와 분리된 독립 실행용이 아닙니다. 헤드리스 모드 대안은 [`harness` 페이지](packages/harness.md)를 참고하세요.

### 공식 MCP SDK

`core` 패키지는 공식 `@modelcontextprotocol/sdk`(v1.32.2)를 사용하며, stdio, SSE, HTTP 전송 방식과 Zod 기반 타입 안전성을 제공합니다.

### 설정 자동 탐색

대부분의 패키지는 `package.json`에 `omp.settings`를 선언합니다. OMPv1의 플러그인 설정 UI(⌘,)는 이 설정을 자동으로 표시합니다. core의 `settings-registry.ts`는 슬래시 명령과 패키지 간 설정을 위해 코드에서 설정에 접근하는 방법을 제공합니다. `*.enabled`를 `false`로 설정하면 다음에 OMP를 시작할 때부터 그 설정이 적용되는 도구가 등록되지 않습니다. 우선순위는 `OMP_PROVIDER_CAPABILITIES_<PACKAGE>_<SETTING>` 환경 변수, 프로젝트의 `.omp/plugin-overrides.json`, OMP의 플러그인 설정, `config.yml`의 `ompProviderCapabilities.<package>` 순입니다. `ompProviderCapabilities` 바로 아래의 `batch.enabled`와 `harness.enabled`는 해당 종류의 패키지를 모두 끕니다. `anonymous.<name>.enabled`는 플러그인 설정 UI에 표시되지 않으므로 `config.yml`이나 환경 변수로 설정하세요.

### 직접 작성하는 코드를 위한 에이전트 루프

프로바이더 패키지는 멀티턴 도구 호출 루프를 실행하는 `DeepSeekAgentSDK` 같은 클래스를 내보냅니다. 도구 호출, 결과, 추론 내용은 프로바이더 고유의 형식으로 다시 전달되며, `result.history`는 다음 실행에 넘길 수 있습니다. 다른 프로바이더로 이어서 실행할 때도 마찬가지입니다. Kiro, Junie, Devin에는 공개 채팅 API가 없으므로 해당 클래스는 사용할 수 없다고 알려 줍니다.

## 프로바이더별 지원 범위

| 프로바이더 | 프로바이더 패키지 | 배치 | 서버 측 도구 | Agent SDK | 하네스 패키지 |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = OMP 네이티브) | 하네스 | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | 하네스 | `codex` |
| xAI | `xai` | ✓ | 에이전트형(검색 제외) | 하네스 | `grok-build` |
| OpenRouter | `openrouter` | ✓ | 배치 중심 | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ 비동기 | — | — | — |
| Microsoft | — | — | — | 하네스 | `copilot` |
| Meta Muse | — | — | — | 하네스 | `muse-code-harness` |
| OpenCode | — | — | — | 하네스 | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | 하네스 | `google-adk` |
| Google Antigravity | — | — | — | **OMP 네이티브** | — |

## 테스트

```bash
bun install
bun test
```

테스트는 실제 API 자격 증명 없이 실행됩니다(`bun test`).

| 테스트 파일 | 범위 |
|---|---|
| `packages/core/tests/*.test.ts` | 배치 상태 머신, 영속화, 적격성 평가, 기능 |
| `packages/harness/tests/harness.test.ts` | 드라이버 계약, 타입, 세션 관리자 |
| `packages/harness/tests/protocol/acp.test.ts` | ACP 프로토콜 클라이언트, JSON-RPC 전송 계층 |
| `packages/claude-code/tests/*.test.ts` | Claude Code 하네스 어댑터 |
| `packages/codex/tests/*.test.ts` | Codex 하네스(`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Google ADK 하네스 |
| `tests/agent-loops.test.ts` | 직접 HTTP 방식 에이전트가 되돌려 보내는 도구 호출과 결과 |
| `tests/anonymous-providers*.test.ts` | 계정이 필요 없고 직접 켜야 하는 프로바이더 |
| `packages/muse-code-harness/tests/*.test.ts` | Muse Code 하네스 어댑터 |
| `packages/grok-build/tests/*.test.ts` | Grok Build ACP 어댑터 |
| `packages/copilot/tests/*.test.ts` | Copilot 하네스 어댑터 |

## 문서

- [기능 매트릭스](../../research/provider-capabilities/CAPABILITY_MATRIX.md) — 프로바이더별 기능 전체 분석(영어)
- [모듈형 아키텍처](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md) — 패키지 구조와 설계(영어)
- [설치 가이드](INSTALLATION.md) — 자세한 설치 방법
- [번역 문서(i18n)](../README.md) — 스페인어(es, es-do), 포르투갈어(pt, pt-br), 중국어(zh), 일본어(ja), 한국어(ko), 독일어(de), 튀르키예어(tr). 패키지의 [메시지도 원하는 언어로 표시](INSTALLATION.md#언어)할 수 있습니다. 찾는 언어가 없나요? [요청해 주세요](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml)

## 기여하기

[CONTRIBUTING.md](../../../CONTRIBUTING.md)(영어)를 참고하세요. 보안 문제는 이슈로 올리지 말고 [비공개로 신고](../../../SECURITY.md)해 주세요.

## 라이선스

[MIT](../../../LICENSE)
