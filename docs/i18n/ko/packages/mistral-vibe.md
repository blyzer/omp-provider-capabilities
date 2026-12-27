# @omp-provider-capabilities/mistral-vibe

OMPv1에서 Mistral Vibe를 외부 코딩 에이전트로 사용합니다. 어댑터는 개발사의 ACP 바이너리인 `vibe-acp`를 실행하고 [harness](harness.md)의 클라이언트로 통신합니다. Mistral API의 배치와 도구는 [mistral](mistral.md)에 있습니다.

## 도구

| 도구 | 기능 |
|---|---|
| `mistral_vibe_spawn` | `task`에 지정한 작업으로 Mistral Vibe 세션을 시작합니다. `workspacePath`는 선택 사항입니다 |
| `mistral_vibe_status` | 상태를 확인합니다. 세션이 끝났으면 답변이나 오류도 함께 반환합니다 |
| `mistral_vibe_cancel` | 실행 중인 세션을 취소합니다 |

## 요구 사항

`vibe`와 `vibe-acp`가 포함된 Vibe CLI를 설치하세요.

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# 또는: uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
```

그런 다음 `vibe`를 한 번 실행해 브라우저나 API 키로 인증하세요. Vibe는 설정을 `~/.vibe/`에 저장합니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## 설정

| 변수 | 용도 |
|---|---|
| `MISTRAL_VIBE_ACP_PATH` | `vibe-acp`가 PATH에 없을 때 사용할 실행 파일 경로 |
| `VIBE_ACP_PATH` | 대체 변수. 위 변수가 설정되지 않았을 때 사용됩니다 |

`mistral-vibe.enabled`를 `false`로 설정하면 이 패키지의 도구가 등록되지 않습니다. 끄려면 `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {mistral-vibe: {enabled: false}}`를 설정하세요.

## 제한 사항

- 세션은 활성 stdio 연결에 의존합니다. OMP가 종료되면 에이전트도 종료됩니다.
- `mistral_vibe_status`는 상태와 소요 시간을 반환합니다. 세션이 끝나면 에이전트의 답변을 `output`에, 오류를 `error`에 담아 반환합니다. 실행 도중 실패하면 `output`이 불완전할 수 있습니다. 토큰 수는 에이전트가 보고할 때만 표시되며, 보고하지 않으면 0입니다.
- 응답할 사람이 없으므로 도구는 에이전트의 권한 요청을 자동으로 거부하고, `mistral_vibe_status`는 거부된 요청을 `declinedPermissions`에 표시합니다. 에이전트에 해당 권한이 필요하면 에이전트의 CLI에서 미리 허용하세요.
- 세션 재개는 코드에서 어댑터의 `resume()` 메서드로만 할 수 있습니다.

## 개발사 문서

- [다른 IDE에서 Vibe 사용하기](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)
- [ACP 설정](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)

## 더 알아보기

- [패키지 README(영어)](../../../../packages/mistral-vibe/README.md)
- [한국어 목차](../INDEX.md)
