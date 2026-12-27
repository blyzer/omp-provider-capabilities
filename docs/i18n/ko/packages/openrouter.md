# @omp-provider-capabilities/openrouter

640개 이상의 모델에 접근할 수 있는 OpenRouter의 배치와 서버 측 도구를 OMPv1에서 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `openrouter_batch_submit` | 배치를 제출하고 작업 ID를 반환합니다. 배치 하나에는 모델 하나만 사용할 수 있습니다 |
| `openrouter_batch_job` | `action`에 따라 `list`, `status`, `results`, `cancel` 중 하나를 수행합니다 |
| `openrouter_server_side_call` | 서버 측 도구와 함께 Responses API를 호출합니다(베타) |

배치에는 보통 50% 할인이 적용됩니다.

`openrouter_server_side_call`에서는 모든 도구가 기본적으로 꺼져 있습니다.

- **Advisor**와 **Subagent**는 `advisorModel` 또는 `subagentModel`에 모델을 지정하면 켜집니다.
- **Fusion**, **Web Fetch**, **Image Generation**, **Shell**, **Web Search**는 각각의 매개변수로 켭니다. Shell과 Web Search 대신 OMPv1의 `bash`와 `web_search`를 권장합니다.

도구 호출 루프인 `OpenRouterAgentSDK`도 내보냅니다. 기본 모델은 `anthropic/claude-sonnet-5.6`입니다.

## 설정

| 변수 | 용도 |
|---|---|
| `OPENROUTER_API_KEY` | 모든 도구에 필수 |

`batch.enabled`는 배치 도구를, `tools.enabled`는 나머지 도구를 제어합니다. 끄려면 예를 들어 `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {openrouter: {batch.enabled: false}}`를 설정하세요.

## 제한 사항

- 모델에 배치용 변형이 있어야 합니다.
- OpenRouter는 조직별로 취소 기능을 활성화합니다. OpenAI가 실행하지 않은 배치를 취소하면 이미 완료된 결과를 잃게 되며, 그 결과에 대한 요금은 그대로 청구됩니다.
- Fusion은 여러 모델에 질의하며 모델마다 요금이 청구됩니다.
- 배치 작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일을 버전 관리에 커밋하지 마세요.

## 설치

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

## 더 알아보기

- [패키지 README(영어)](../../../../packages/openrouter/README.md)
- [한국어 목차](../INDEX.md)
