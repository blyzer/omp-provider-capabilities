# @omp-provider-capabilities/copilot

공식 `@microsoft/copilot-sdk`를 통해 OMPv1에서 GitHub Copilot을 외부 코딩 에이전트로 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `copilot_spawn` | `task`에 지정한 작업으로 GitHub Copilot 세션을 시작합니다. `workspacePath`와 `model`은 선택 사항입니다 |
| `copilot_status` | 상태를 확인합니다. 세션이 끝났으면 답변이나 오류도 함께 반환합니다 |
| `copilot_cancel` | 실행 중인 세션을 취소합니다 |

코드에서도 사용할 수 있습니다.

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter({ permissions: "decline" });
const session = await adapter.start({
  task: "Implement a binary search tree",
  workspacePath: "/path/to/project",
});

for await (const event of adapter.events(session)) {
  console.log(event.type, event);
}

await adapter.dispose();
```

## 요구 사항

- `@microsoft/copilot-sdk`(선택적 peer 의존성). 없으면 세션이 실패하고 설치 방법을 알려 주는 오류가 표시됩니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

SDK는 `~/.omp/plugins` 안에 설치하세요. 다른 디렉터리에 설치하면 플러그인이 SDK를 찾지 못합니다.

## 설정

`copilot.enabled`를 `false`로 설정하면 이 패키지의 도구가 등록되지 않습니다. 끄려면 `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {copilot: {enabled: false}}`를 설정하세요.

## 제한 사항

- `copilot_status`는 상태와 소요 시간을 반환합니다. 세션이 끝나면 에이전트의 답변을 `output`에, 오류를 `error`에 담아 반환합니다. 실행 도중 실패하면 `output`이 불완전할 수 있습니다.
- `usage`는 하위 에이전트를 포함한 모든 모델 호출의 토큰과 요청 수를 합산합니다. `inputTokens`에는 캐시된 토큰도 포함됩니다. Copilot이 비용을 달러로 알려 주지 않으므로 비용은 포함되지 않습니다.
- **도구는 Copilot의 권한 요청을 거부합니다.** 응답할 사람이 없기 때문이며, `copilot_status`는 거부된 요청을 `declinedPermissions`에 표시합니다. 묻지 않고 모든 요청을 승인하려면 `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve`를 실행하고 OMP를 다시 시작하세요. 이 설정은 모든 프로젝트에 적용되므로, 어느 프로젝트에서든 괜찮은 경우에만 사용하세요. 정책상 사람이 직접 처리해야 하는 요청은 이 경우에도 거부됩니다. 프로젝트의 파일이나 환경 변수로는 이 설정을 바꿀 수 없습니다. 프로젝트의 `.env` 파일이 `HOME`이나 `XDG_DATA_HOME`처럼 OMP 파일의 위치를 결정하는 변수를 설정하면 그 프로젝트에서는 요청이 항상 거부됩니다. OMP 파일을 `~/.omp` 밖에 두는 경우 Linux에서 `/fork` 또는 `/restart`를 실행한 뒤에도 마찬가지입니다. 또한 `PI_CODING_AGENT_DIR`에 상대 경로가 들어 있거나, `XDG_DATA_HOME`에 OMP 파일이 있는 폴더로 이어지는 상대 경로가 들어 있으면 모든 시스템에서 항상 거부됩니다. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {copilot: {permissions: approve}}`를 설정하세요.
- 코드에서 사용할 때 `createCopilotAdapter()`는 응답을 기다립니다. `status().pendingApprovals`를 읽고 `approve()`로 응답하거나, `permissions: "decline"` 또는 `"approve"`를 전달하세요.
- 여러 세션을 동시에 실행할 수 있지만, 영구 세션과 세션 재개는 지원하지 않습니다.
- 모델은 Copilot의 모델 ID로 `model`에 지정하세요. 지정하지 않으면 Copilot의 기본 모델을 사용합니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/copilot/README.md)
- [한국어 목차](../INDEX.md)
