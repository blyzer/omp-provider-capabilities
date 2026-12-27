# @omp-provider-capabilities/kilo

60개 이상의 프로바이더가 제공하는 모델 500개 이상을 모아 둔 Kilo 게이트웨이용 에이전트 루프입니다. 코드에서 import해 사용하는 패키지입니다. OMP 도구를 등록하거나 채팅에 모델을 추가하지 않습니다. OMPv1이 이미 이 프로바이더를 네이티브로 지원하기 때문입니다. 마켓플레이스에 없으며 `scripts/install.sh`로 설치되지도 않습니다.

## 내보내는 항목

- **`KiloAgentSDK`**: 직접 정의한 도구로 멀티턴 에이전트 루프를 실행합니다. 기본 모델은 `kilo-auto/efficient`입니다.
- `KILO_PROVIDER_ID`: 프로바이더 식별자입니다.

```typescript
import { KiloAgentSDK } from "@omp-provider-capabilities/kilo";

const agent = new KiloAgentSDK(apiKey);
const result = await agent.run("안녕하세요", { model: "kilo-auto/efficient" });
console.log(result.error ?? result.output);
```

`result.history`에는 대화 내용이 들어 있으며, 다음 실행에 넘길 수 있습니다. 다른 프로바이더로 이어서 실행할 때도 마찬가지입니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## 설정

클래스는 생성자에서 API 키를 받으며, 환경 변수는 읽지 않습니다.

## 관련 패키지

- Kilo Code를 외부 에이전트로 사용하려면 [kilo-code](kilo-code.md)를 설치하세요.
- 계정 없이 Kilo의 무료 모델을 사용하려면 [anonymous-providers](anonymous-providers.md)를 참고하세요.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/kilo/README.md)
- [한국어 목차](../INDEX.md)
