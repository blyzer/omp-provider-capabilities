# @omp-provider-capabilities/qwen

OpenAI 호환 API를 통해 Qwen(Alibaba/Dashscope)의 배치를 OMPv1에서 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `qwen_batch_submit` | 배치를 제출하고 작업 ID를 반환합니다. 배치 하나에는 모델 하나만 사용할 수 있습니다 |
| `qwen_batch_job` | `action`에 따라 `list`, `status`, `results`, `cancel` 중 하나를 수행합니다 |

배치에는 50% 할인이 적용되며 256K 컨텍스트를 지원합니다.

도구 호출 루프인 `QwenAgentSDK`도 내보냅니다. 기본 모델은 `qwen3.7-plus`입니다.

## 설정

| 변수 | 용도 |
|---|---|
| `DASHSCOPE_API_KEY` | 필수 |
| `DASHSCOPE_BATCH_BASE_URL` | 선택 사항: 배치 엔드포인트를 변경합니다 |

키는 리전별로 다릅니다. 기본적으로 베이징 엔드포인트를 사용합니다. 싱가포르 키를 사용한다면 다음과 같이 설정하세요.

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

`batch.enabled`는 배치 도구를 제어합니다. 끄려면 `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {qwen: {batch.enabled: false}}`를 설정하세요.

## 제한 사항

- 배치 작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일을 버전 관리에 커밋하지 마세요.

## 설치

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## 더 알아보기

- [패키지 README(영어)](../../../../packages/qwen/README.md)
- [한국어 목차](../INDEX.md)
