# @omp-provider-capabilities/junie

JetBrains Junie의 메타데이터와 유틸리티입니다. 자체 키(BYOK)로 사용할 수 있는 프로바이더 정보와 Mellum 모델 호스팅 설정을 제공합니다. OMPv1이 이미 Junie를 네이티브로 지원하므로 채팅에 모델을 추가하지 않습니다. 마켓플레이스에 없으며 `scripts/install.sh`로 설치되지도 않습니다.

## 도구

| 도구 | 기능 |
|---|---|
| `junie_capabilities` | Junie의 기능(BYOK, Mellum, MCP, ACP)을 JSON으로 반환합니다 |

## 내보내는 항목

- `getJunieCapabilities()`: 도구와 같은 데이터를 반환합니다. BYOK 프로바이더인 Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama, LM Studio가 포함됩니다.
- `MELLUM_MODELS`, `isMellumModel()`, `getMellumHostingConfig()`: Mellum 모델과 이를 Ollama 또는 vLLM으로 호스팅하는 명령입니다. Hugging Face 저장소와 필요한 VRAM도 알려 줍니다.
- `JUNIE_ENV_VARS`, `getJunieAuthUrl()`: Junie의 환경 변수 이름과 인증용 URL입니다.
- `JunieAgentSDK`: Junie에는 공개 채팅 API가 없으므로 `isAvailable()`은 `false`를 반환하고, `run()`은 그 이유를 설명하는 오류를 반환합니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/junie
```

## 설정

이 패키지에는 키가 필요 없습니다. `JUNIE_API_KEY`나 `JUNIE_MODEL` 같은 `JUNIE_ENV_VARS`의 변수는 이 확장이 아니라 Junie가 사용합니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/junie/README.md)
- [한국어 목차](../INDEX.md)
