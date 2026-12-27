# @omp-provider-capabilities/xai

xAI의 배치와 에이전트형 도구를 OMPv1에서 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `xai_batch_submit` | 배치를 제출하고 작업 ID를 반환합니다. |
| `xai_batch_job` | `action`에 따라 `list`, `status`, `results`, `cancel` 중 하나를 수행합니다 |
| `xai_agentic_call` | xAI의 내장 도구와 함께 Responses API를 호출합니다 |

xAI가 할인 대상으로 지정한 모델은 배치에 20% 할인이 적용됩니다.

`xai_agentic_call`은 기본적으로 코드 실행을 켭니다. 나머지는 선택 사항입니다. X Search, Collections Search(`collectionIds` 필요), Image Generation, 원격 MCP, Web Search를 켤 수 있습니다. 웹 검색에는 OMPv1의 `web_search`를 권장합니다.

패키지에는 Responses API 기반 도구 호출 루프인 `xAIAgentSDK`도 들어 있습니다. 기본 모델은 `grok-4.6`입니다.

## 설정

| 변수 | 용도 |
|---|---|
| `XAI_API_KEY` | 모든 도구에 필수 |

`batch.enabled`는 배치 도구를, `tools.enabled`는 나머지 도구를 제어합니다. 끄려면 예를 들어 `omp plugin config set @omp-provider-capabilities/xai batch.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {xai: {batch.enabled: false}}`를 설정하세요.

## 제한 사항

- **원격 MCP 도구는 승인을 요청하지 않고 실행됩니다.** 신뢰하는 서버만 지정하고 `allowedTools`로 범위를 제한하세요.
- 배치 작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일을 버전 관리에 커밋하지 마세요.
- Grok Build를 외부 에이전트로 사용하려면 [grok-build](grok-build.md)를 설치하세요.

## 설치

```sh
omp plugin install @omp-provider-capabilities/xai
```

## 더 알아보기

- [패키지 README(영어)](../../../../packages/xai/README.md)
- [한국어 목차](../INDEX.md)
