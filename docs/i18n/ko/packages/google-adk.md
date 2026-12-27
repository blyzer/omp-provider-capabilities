# @omp-provider-capabilities/google-adk

Google의 공식 Agent Development Kit(`@google/adk`)를 통해 OMPv1에서 백그라운드로 Gemini 모델에 질의합니다. OMPv1이 네이티브로 지원하는 Google Antigravity와는 다릅니다.

## 도구

| 도구 | 기능 |
|---|---|
| `google_adk_spawn` | `task`에 지정한 작업으로 세션을 시작합니다. `model`에 Gemini 모델 ID를 지정할 수 있습니다(선택 사항) |
| `google_adk_status` | 상태를 확인합니다. 세션이 끝났으면 답변이나 오류도 함께 반환합니다 |
| `google_adk_cancel` | 실행 중인 세션을 취소합니다 |

여러 세션을 동시에 실행하고 각각 따로 취소할 수 있습니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

이 명령은 `@google/adk`도 함께 설치합니다. `@google/adk`는 다른 확장의 간섭을 받지 않도록 별도의 프로세스에서 실행됩니다.

## 설정

`GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY`, `GEMINI_API_KEY` 중 하나를 설정하세요.

`googleAdk.enabled`를 `false`로 설정하면 이 패키지의 도구가 등록되지 않습니다. 끄려면 `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {google-adk: {enabled: false}}`를 설정하세요.

## 제한 사항

- **텍스트 전용**: 에이전트에는 도구가 없습니다. 파일을 읽거나, 코드를 수정하거나, 명령을 실행할 수 없습니다.
- 모델은 `task`의 텍스트만 볼 수 있으므로 필요한 컨텍스트를 모두 그 안에 넣으세요.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/google-adk/README.md)
- [한국어 목차](../INDEX.md)
