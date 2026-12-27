# @omp-provider-capabilities/google

Gemini 모델용 에이전트 루프입니다. 코드에서 import해 사용하는 패키지입니다. OMP 도구를 등록하거나 채팅에 모델을 추가하지 않습니다. OMPv1이 이미 이 프로바이더를 네이티브로 지원하기 때문입니다. 마켓플레이스에 없으며 `scripts/install.sh`로 설치되지도 않습니다.

## 내보내는 항목

- **`GoogleAgentSDK`**: 직접 정의한 도구로 멀티턴 에이전트 루프를 실행합니다. 기본 모델은 `gemini-flash-latest`입니다.
- `GOOGLE_PROVIDER_ID`: 프로바이더 식별자입니다.

```typescript
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";

const agent = new GoogleAgentSDK(apiKey);
const result = await agent.run("안녕하세요", { model: "gemini-flash-latest" });
console.log(result.error ?? result.output);
```

`result.history`에는 대화 내용이 들어 있으며, 다음 실행에 넘길 수 있습니다. 다른 프로바이더로 이어서 실행할 때도 마찬가지입니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/google
```

## 설정

클래스는 생성자에서 API 키를 받으며, 환경 변수는 읽지 않습니다. 항상 이 키로 Gemini HTTP API를 호출합니다. `@google/adk`를 사용하지 않으며 선택적 의존성도 필요 없습니다.

## 관련 패키지

- Google ADK를 사용해 OMP에서 백그라운드로 Gemini에 질의하려면 [google-adk](google-adk.md)를 사용하세요.
- Google Antigravity는 OMPv1이 네이티브로 지원합니다.

## Gemini API CLI

Google의 [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli)(`gemini-api`)를 사용하면 에이전트가 셸 명령으로 음악·동영상 생성, 파일 및 YouTube 동영상 분석, 음성 텍스트 변환, Deep Research를 실행할 수 있습니다. 이 패키지도 어댑터도 필요 없습니다. OMPv1은 Google의 스킬을 통해 이 CLI를 사용할 수 있습니다. [CLI를 설치](https://github.com/google-gemini/gemini-api-cli#installation)하고 [Google AI Studio](https://aistudio.google.com/api-keys)에서 발급받은 키를 `GEMINI_API_KEY`에 설정한 다음(`GOOGLE_API_KEY`는 읽지 않습니다) 아래 명령으로 스킬을 추가하고 OMP를 다시 시작하세요.

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

이 CLI는 베타 버전이며, 기본 모델 대부분은 유료 키가 필요합니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/google/README.md)
- [한국어 목차](../INDEX.md)
