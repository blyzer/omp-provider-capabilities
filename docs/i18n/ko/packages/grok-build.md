# @omp-provider-capabilities/grok-build

OMPv1에서 Grok Build를 외부 코딩 에이전트로 사용합니다. 어댑터는 `grok agent stdio`를 실행하고 [harness](harness.md)의 ACP 클라이언트로 에이전트와 통신합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `grok_build_spawn` | `task`에 지정한 작업으로 Grok Build 세션을 시작합니다. `workspacePath`는 선택 사항입니다 |
| `grok_build_status` | 상태를 확인합니다. 세션이 끝났으면 답변이나 오류도 함께 반환합니다 |
| `grok_build_cancel` | 실행 중인 세션을 취소합니다 |

## 요구 사항

- Grok Build CLI가 설치되고 인증되어 있어야 하며, `grok agent stdio`를 사용할 수 있어야 합니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## 설정

| 변수 | 용도 |
|---|---|
| `GROK_BUILD_PATH` | `grok`이 PATH에 없을 때 사용할 실행 파일 경로 |

`grok-build.enabled`를 `false`로 설정하면 이 패키지의 도구가 등록되지 않습니다. 끄려면 `omp plugin config set @omp-provider-capabilities/grok-build grok-build.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {grok-build: {enabled: false}}`를 설정하세요.

## 제한 사항

- 세션은 활성 stdio 연결에 의존합니다. OMP가 종료되면 에이전트도 종료됩니다.
- `grok_build_status`는 상태와 소요 시간을 반환합니다. 세션이 끝나면 에이전트의 답변을 `output`에, 오류를 `error`에 담아 반환합니다. 실행 도중 실패하면 `output`이 불완전할 수 있습니다. 토큰 수는 에이전트가 보고할 때만 표시되며, 보고하지 않으면 0입니다.
- 응답할 사람이 없으므로 도구는 에이전트의 권한 요청을 자동으로 거부하고, `grok_build_status`는 거부된 요청을 `declinedPermissions`에 표시합니다. 에이전트에 해당 권한이 필요하면 에이전트의 CLI에서 미리 허용하세요.
- 세션 재개는 코드에서 어댑터의 `resume()` 메서드로만 할 수 있습니다.

## 다른 모드

OMP와 분리해 독립적으로 실행할 수 있도록 Grok Build는 WebSocket 서버(`grok agent serve`), WebSocket 릴레이, 헤드리스 모드(`grok -p`)를 제공합니다. 명령은 [harness](harness.md)에 있습니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/grok-build/README.md)
- [한국어 목차](../INDEX.md)
