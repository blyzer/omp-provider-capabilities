# @omp-provider-capabilities/codex

공식 `@openai/codex-sdk`를 통해 OMPv1에서 OpenAI Codex를 외부 코딩 에이전트로 사용합니다. 채팅 프로바이더를 추가하는 것은 아니며, 추론에는 여전히 OMP 네이티브인 `openai-codex-*`를 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `codex_spawn` | `task`에 지정한 작업으로 Codex 세션을 시작합니다. `workspacePath`와 `model`은 선택 사항입니다 |
| `codex_status` | 상태를 확인합니다. 세션이 끝났으면 답변이나 오류도 함께 반환합니다 |
| `codex_cancel` | 실행 중인 세션을 취소합니다 |

어댑터는 `thread.runStreamed()`로 이벤트를 스트리밍하고, `turn.completed` 이벤트에서 사용량을 가져옵니다.

## 요구 사항

- `@openai/codex-sdk`(선택적 peer 의존성)
- Codex CLI 또는 ChatGPT 로그인, 혹은 `OPENAI_API_KEY`. 이 변수가 설정되지 않았으면 `CODEX_API_KEY`를 사용합니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

SDK는 `~/.omp/plugins` 안에 설치하세요. 다른 디렉터리에 설치하면 플러그인이 SDK를 찾지 못합니다.

## 설정

`codex.enabled`를 `false`로 설정하면 이 패키지의 도구가 등록되지 않습니다. 끄려면 `omp plugin config set @omp-provider-capabilities/codex codex.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {codex: {enabled: false}}`를 설정하세요.

## 제한 사항

- `codex_status`는 상태와 소요 시간을 반환합니다. 세션이 끝나면 에이전트의 답변을 `output`에, 오류를 `error`에 담아 반환합니다. 실행 도중 실패하면 `output`이 불완전할 수 있습니다.
- OMP 도구로는 에이전트의 권한 요청에 응답할 수 없습니다. 권한은 Codex에서 설정하세요.
- Codex는 디렉터리가 Git 저장소인지 확인하지 않고 시작하므로, 지정하는 `workspacePath`를 잘 확인하세요.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/codex/README.md)
- [한국어 목차](../INDEX.md)
