# @omp-provider-capabilities/anonymous-providers

계정이 필요 없는 모델 프로바이더를 `registerProvider`로 OMPv1에 추가합니다. 프록시를 사용하지 않고 자격 증명도 저장하지 않습니다. **모든 프로바이더는 직접 켜기 전까지 꺼져 있습니다.**

## 설치

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

마켓플레이스에 없으며 `scripts/install.sh`로 설치되지도 않습니다. 이름을 지정해 설치해야 합니다.

## 프로바이더 켜기

`~/.omp/agent/config.yml`에서 `anonymous.<name>.enabled`를 불리언 값 `true`로 설정하세요.

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

환경 변수를 사용할 수도 있습니다.

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Kilo 무료 모델
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

문자열 `"yes"`를 포함한 다른 값은 모두 꺼진 상태로 처리됩니다. 변경 사항은 다음에 OMP를 시작할 때 적용됩니다. 켜져 있는 프로바이더의 개인정보 안내는 OMP를 시작한 뒤 첫 세션이 시작될 때 표시됩니다.

OMP 19.0.1에서 `omp --model kilo-anon/<id>`는 `:free`로 끝나는 ID처럼 콜론이 들어 있는 ID를 찾지 못합니다. 이 옵션에는 `kilo-anon/kilo-auto/free`를 사용하거나, 세션 안에서 `/model`로 모델을 선택하세요.

## 프로바이더

| 프로바이더 | OMP에서의 이름 | 모델 | 개인정보 | 제한 |
|---|---|---|---|---|
| Kilo Gateway 무료 모델 | `kilo-anon` | 목록에 `isFree: true`로 표시되고 텍스트를 생성하는 모델만 | Kilo는 요청을 기록하며 모델 학습에 사용할 수 있습니다 | IP 주소별로 요청 횟수가 제한되며 구체적인 수치는 공개되지 않았습니다. 무료 모델 목록은 몇 시간 안에도 바뀝니다 |
| AI Horde | `aihorde-anon` | 컨텍스트가 16,000토큰 이상인 텍스트 모델 | 프롬프트가 자원봉사자의 워커로 전송되며, 프롬프트와 IP가 수집됩니다 | 대기열 우선순위가 가장 낮으며, 사용 가능한 워커는 수시로 바뀝니다 |
| LLM7 | `llm7-anon` | 없음 | 확인되지 않음 | **차단됨**: 익명 사용 조건에 관한 공식 문서를 찾지 못했습니다 |

## 켜기 전에

- **기밀 코드나 데이터를 보내지 마세요.**
- **Kilo**: [약관](https://kilo.ai/terms)에 따라 Kilo는 소스 코드를 포함해 사용자가 보낸 내용을 서비스 개선에 사용할 수 있습니다. Kilo에서 제공하는 NVIDIA 무료 모델은 체험용이므로 개인정보나 기밀 데이터를 보내서는 안 됩니다.
- **AI Horde**: [약관](https://aihorde.net/terms)과 [개인정보 처리방침](https://aihorde.net/privacy)을 읽어 보세요. 암호화폐와 관련된 사용과 경찰 조직에 도움이 되는 사용을 금지하며, 사용자는 13세를 넘어야 합니다.

## 보장 사항

- **무료에서 유료로 절대 넘어가지 않습니다**: 목록 자체에 무료로 표시된 모델만 등록합니다.
- **카탈로그를 조용히 비우지 않습니다**: 서버에 장애가 있거나 응답이 올바르지 않으면 오류를 알리고, OMPv1은 캐시된 목록을 24시간 동안 유지합니다.
- **기존 설정을 덮어쓰지 않습니다**: 이름이나 연결이 `models.yml`에 이미 있는 프로바이더는 건너뜁니다.
- **HTTPS만 사용합니다**: 테스트용 루프백 주소만 예외입니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/anonymous-providers/README.md)
- [한국어 목차](../INDEX.md)
