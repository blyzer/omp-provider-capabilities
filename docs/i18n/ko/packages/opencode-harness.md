# @omp-provider-capabilities/opencode-harness

공식 `@opencode/sdk`를 통해 OMPv1에서 OpenCode를 외부 코딩 에이전트로 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `opencode_spawn` | `task`에 지정한 작업으로 OpenCode 세션을 시작합니다. `workspacePath`와 `model`은 선택 사항입니다 |
| `opencode_status` | 상태를 확인합니다. 세션이 끝났으면 답변이나 오류도 함께 반환합니다 |
| `opencode_cancel` | 실행 중인 세션을 취소합니다 |

OpenCode는 이 어댑터와 별개로 서버 모드(`opencode serve`)와 웹 UI(`opencode web`)도 제공합니다.

## 요구 사항

- `@opencode/sdk`(선택적 peer 의존성)
- 설치 및 인증된 OpenCode CLI

## 설치

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

SDK는 `~/.omp/plugins` 안에 설치하세요. 다른 디렉터리에 설치하면 플러그인이 SDK를 찾지 못합니다.

## 설정

`opencodeHarness.enabled`를 `false`로 설정하면 이 패키지의 도구가 등록되지 않습니다. 끄려면 `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {opencode-harness: {enabled: false}}`를 설정하세요.

## 제한 사항

- `opencode_status`는 상태와 소요 시간을 반환합니다. 세션이 끝나면 에이전트의 답변을 `output`에, 오류를 `error`에 담아 반환합니다. 실행 도중 실패하면 `output`이 불완전할 수 있습니다.
- `usage`는 하위 에이전트를 포함한 모든 모델 호출의 토큰을 합산하고, `requests`에는 에이전트의 단계 수를 합산합니다. OpenCode가 추정한 달러 비용도 합산합니다. `inputTokens`에는 캐시된 토큰이 포함되지 않습니다.
- OpenCode 설정에 따라 에이전트가 권한을 요청하면, 응답할 사람이 없으므로 **도구가 요청을 거부하고** `opencode_status`가 이를 `declinedPermissions`에 표시합니다. 에이전트는 해당 권한 없이 계속 진행합니다. 허용하려는 항목은 OpenCode 설정에서 `allow`로 지정하세요. 사용자에게 하는 질문도 무시됩니다.
- 코드에서 사용할 때 `createOpenCodeAdapter()`는 응답을 기다립니다. `status().pendingApprovals`를 읽고 `approve()`로 응답하거나, `permissions: "decline"` 또는 `"approve"`를 전달하세요. 승인은 해당 요청 하나에만 적용되며, 하나를 거부하면 같은 단계의 다른 요청도 함께 거부됩니다.
- 세션은 하위 에이전트와 백그라운드 명령까지 모두 끝나야 종료됩니다. 명령만 남으면 최대 10분까지 기다립니다. 서버처럼 끝나지 않는 명령이 있기 때문입니다. 그 뒤에는 OpenCode가 명령을 중지합니다. 코드에서는 `shellWaitMs`로 이 시간을 바꿀 수 있습니다.
- 모델은 OpenCode의 ID를 사용해 `provider/model` 형식으로 `model`에 지정하세요. 지정하지 않으면 OpenCode 설정의 모델을 사용합니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/opencode-harness/README.md)
- [한국어 목차](../INDEX.md)
