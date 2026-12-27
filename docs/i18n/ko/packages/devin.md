# @omp-provider-capabilities/devin

코드에서 import해 사용하는 Devin 패키지입니다. OMP 도구를 등록하거나 채팅에 모델을 추가하지 않습니다. OMPv1이 이미 이 프로바이더를 네이티브로 지원하기 때문입니다. 마켓플레이스에 없으며 `scripts/install.sh`로 설치되지도 않습니다.

## 내보내는 항목

- **`DevinAgentSDK`**: 공통 `AgentSDK` 인터페이스를 구현하지만, Devin에는 공개 채팅 API가 없습니다. 따라서 `isAvailable()`은 `false`를 반환하고, `run()`은 아무것도 전송하지 않은 채 그 이유를 설명하는 오류를 반환합니다.
- `DEVIN_PROVIDER_ID`: 프로바이더 식별자입니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/devin
```

## 설정

키나 환경 변수가 필요 없습니다.

## 대신 사용할 것

SWE 모델을 사용할 수 있는 OMPv1 내장 Devin 프로바이더를 사용하세요.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/devin/README.md)
- [한국어 목차](../INDEX.md)
