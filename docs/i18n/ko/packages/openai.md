# @omp-provider-capabilities/openai

OpenAI의 배치와 호스팅 도구를 OMPv1에서 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `openai_batch_submit` | 배치를 제출하고 작업 ID를 반환합니다. 배치 하나에는 모델 하나만 사용할 수 있습니다 |
| `openai_batch_job` | `action`에 따라 `list`, `status`, `results`, `cancel` 중 하나를 수행합니다 |
| `openai_server_side_call` | OpenAI가 호스팅하는 도구와 함께 Responses API를 호출합니다 |

배치에는 50% 할인이 적용됩니다.

`openai_server_side_call`은 기본적으로 Code Interpreter를 켭니다. 나머지는 선택 사항입니다. File Search(`vectorStoreIds` 필요), Image Generation, 원격 MCP, Shell, Web Search를 켤 수 있습니다. Shell과 Web Search 대신 OMPv1의 `bash`와 `web_search`를 권장합니다.

패키지에는 Responses API 기반 도구 호출 루프인 `OpenAIAgentSDK`도 들어 있습니다. 기본 모델은 `gpt-6.1-sol`입니다. 항상 생성자에서 받은 키로 OpenAI HTTP API를 호출합니다. `@openai/agents`를 사용하지 않으며 선택적 의존성도 필요 없습니다.

## 설정

| 변수 | 용도 |
|---|---|
| `OPENAI_API_KEY` | 모든 도구에 필수 |

`batch.enabled`는 배치 도구를, `tools.enabled`는 나머지 도구를 제어합니다. 끄려면 예를 들어 `omp plugin config set @omp-provider-capabilities/openai batch.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {openai: {batch.enabled: false}}`를 설정하세요.

## 제한 사항

- **원격 MCP 도구는 승인을 요청하지 않고 실행됩니다.** 신뢰하는 서버만 지정하고 `allowedTools`로 범위를 제한하세요.
- 배치 작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일을 버전 관리에 커밋하지 마세요.

## 설치

```sh
omp plugin install @omp-provider-capabilities/openai
```

## 더 알아보기

- [패키지 README(영어)](../../../../packages/openai/README.md)
- [한국어 목차](../INDEX.md)
