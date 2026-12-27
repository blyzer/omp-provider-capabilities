# @omp-provider-capabilities/cloudflare

큐 기반으로 동작하는 Cloudflare Workers AI의 비동기 배치를 OMPv1에서 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `cloudflare_batch_submit` | 배치를 제출하고 작업 ID를 반환합니다. 배치 하나에는 모델 하나만 사용할 수 있습니다 |
| `cloudflare_batch_job` | `action`에 따라 `list`, `status`, `results` 중 하나를 수행합니다 |

도구 호출 루프인 `CloudflareAgentSDK`도 내보냅니다. 기본 모델은 `@cf/meta/llama-3.3-70b-instruct-fp8-fast`입니다.

## 설정

| 변수 | 용도 |
|---|---|
| `CLOUDFLARE_API_TOKEN` | 필수 |
| `CLOUDFLARE_ACCOUNT_ID` | 필수 |

`batch.enabled`는 배치 도구를 제어합니다. 끄려면 `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}`를 설정하세요.

## 제한 사항

- Cloudflare에서는 이미 큐에 들어간 배치를 취소할 수 없습니다.
- 입력은 모델별 배치 스키마를 따릅니다. `gpt-oss`는 `maxTokens`를 받지 않으며, Llama 3.3에는 메시지를 하나의 프롬프트로 합쳐 전달합니다.
- 배치 작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일을 버전 관리에 커밋하지 마세요.

## 설치

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## 더 알아보기

- [패키지 README(영어)](../../../../packages/cloudflare/README.md)
- [한국어 목차](../INDEX.md)
