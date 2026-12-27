# @omp-provider-capabilities/core

다른 패키지들이 공유하는 인프라 라이브러리입니다. 확장이 아니므로 도구를 등록하지 않으며, 보통 프로바이더나 하네스의 의존성으로 자동 설치됩니다.

## 제공하는 기능

- **배치**: 상태 머신, JSON 영속화, 적격성 평가, OpenAI 호환 API용 클라이언트, 그리고 `*_batch_submit`과 `*_batch_job` 도구를 만드는 `registerBatchTools`를 제공합니다.
- **자격 증명**: `CredentialResolver`는 각 배치 API에 필요한 환경 변수가 있는지만 확인합니다. 인증은 OMP가 담당합니다.
- **기능 레지스트리**: `CapabilityRegistry`와 `BetaFeatureRegistry`는 각 프로바이더가 지원하는 기능을 기술합니다.
- **에이전트 루프**: `AgentSDK` 인터페이스, `AgentSDKRegistry`, 그리고 `runAgentLoop`, `runChatCompletionsAgent`, `runResponsesAgent` 함수를 제공합니다.
- **MCP**: 공식 `@modelcontextprotocol/sdk`를 `createMCPServer` 같은 헬퍼 함수와 함께 다시 내보냅니다.
- **설정**: `getSettings`, `writeSettings`, `getAllSettings`를 제공합니다.
- **테이블 기반 프로바이더 등록**: `anonymous-providers`가 사용하는 `createTableRegistrar`를 제공합니다.

## 설정

`getSettings`는 `~/.omp/agent/config.yml`의 `ompProviderCapabilities` 섹션을 읽습니다. `OMP_PROVIDER_CAPABILITIES_*` 환경 변수가 파일보다 우선합니다. `PI_CODING_AGENT_DIR`을 설정하면 해당 디렉터리에서 파일을 찾습니다.

## 설치

```sh
npm install @omp-provider-capabilities/core
```

이 명령은 직접 작성하는 코드에서 라이브러리를 import할 때만 필요합니다. 이 라이브러리가 필요한 패키지는 알아서 함께 설치합니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/core/README.md)
- [한국어 목차](../INDEX.md)
