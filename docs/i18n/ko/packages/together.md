# @omp-provider-capabilities/together

다양한 오픈소스 모델에 접근할 수 있는 Together AI의 배치를 OMPv1에서 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `together_batch_submit` | 배치를 제출하고 작업 ID를 반환합니다. 배치 하나에는 모델 하나만 사용할 수 있습니다 |
| `together_batch_job` | `action`에 따라 `list`, `status`, `results`, `cancel` 중 하나를 수행합니다 |

도구 호출 루프인 `TogetherAgentSDK`도 내보냅니다. 기본 모델은 `zai-org/GLM-5.3-Flash`입니다.

## 설정

| 변수 | 용도 |
|---|---|
| `TOGETHER_API_KEY` | 필수 |

`batch.enabled`는 배치 도구를 제어합니다. 끄려면 `omp plugin config set @omp-provider-capabilities/together batch.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {together: {batch.enabled: false}}`를 설정하세요.

## 제한 사항

- 채팅 모델에는 배치 할인이 없습니다. 대신 배치에는 별도의 속도 제한이 적용된다는 장점이 있습니다.
- 배치 작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일을 버전 관리에 커밋하지 마세요.

## 설치

```sh
omp plugin install @omp-provider-capabilities/together
```

## 더 알아보기

- [패키지 README(영어)](../../../../packages/together/README.md)
- [한국어 목차](../INDEX.md)
