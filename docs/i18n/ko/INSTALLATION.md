# 설치 가이드

이 확장은 필요에 따라 **4가지 방법**으로 설치할 수 있습니다.

## 빠른 시작

로컬 체크아웃에서 가장 빠르게 시작하는 방법입니다.

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

이 명령은 **권장 확장 패키지 20개**(배치 프로바이더 + 개발사 하네스)의 심볼릭 링크를 `~/.omp/agent/extensions/`에 만들고, OMPv1은 이 디렉터리에서 확장을 자동으로 찾습니다.

`core`와 `harness`는 **라이브러리**입니다. 스크립트는 import 전용 패키지(`google`, `deepseek`, `kimi`, …)를 건너뜁니다. OMPv1이 해당 프로바이더를 이미 지원하기 때문입니다. 이름을 지정해 설치하는 `anonymous-providers`도 건너뜁니다. Antigravity는 OMPv1이 네이티브로 지원하므로 여기에는 패키지가 없습니다.

---

## 방법 1: OMP 마켓플레이스

저장소의 `.omp-plugin/marketplace.json`에 OMP 마켓플레이스 카탈로그가 있습니다.

```bash
# 이 저장소를 마켓플레이스로 추가
omp plugin marketplace add blyzer/omp-provider-capabilities

# 사용 가능한 플러그인 둘러보기
omp plugin discover omp-provider-capabilities

# 프로바이더 또는 하네스 어댑터 설치
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### 마켓플레이스에서 제공하는 플러그인

권장 플러그인만 있습니다(배치 프로바이더 + `mistral-vibe`를 포함한 개발사 하네스). import 전용 패키지와 `anonymous-providers`는 npm에는 있지만 이 카탈로그에는 없습니다.

| 플러그인 | 설명 |
|---|---|
| `anthropic@…` … `cloudflare@…` | 배치 또는 고유한 호스팅 도구를 제공하는 프로바이더 |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | 공식 SDK 하네스 어댑터 |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | ACP 하네스 어댑터 |

---

## 방법 2: npm + omppackages.com (공개 배포 시 권장)

각 패키지는 npm에 게시됩니다. npm에 올라간 패키지는 약 30분 안에 공식 OMP 플러그인 카탈로그인 [omppackages.com](https://omppackages.com)에 자동으로 표시됩니다. 이 카탈로그는 npm에서 `omp-package`, `omp-plugin`, `omp-extension`, `oh-my-pi` 키워드가 있는 패키지를 읽어 옵니다.

### npm에 게시하기

```bash
# 드라이 런: 무엇이 게시될지 확인
bash scripts/publish.sh

# 모든 패키지 게시
bash scripts/publish.sh publish

# 패키지 하나만 게시
bash scripts/publish.sh publish anthropic
```

`NPM_TOKEN`이 설정되어 있으면 `main`에 푸시할 때 CI(`.github/workflows/publish.yml`)도 게시를 수행합니다. 풀 리퀘스트에서는 같은 워크플로가 토큰 없이 드라이 런으로 실행됩니다.

### omppackages.com이 패키지를 찾는 방법

이 사이트는 30분마다 npm에서 OMP 관련 키워드가 있는 패키지를 검색합니다. 이 저장소의 확장 패키지에는 필요한 키워드가 들어 있으므로 게시하면 자동으로 표시됩니다.

omppackages.com의 패키지 상태는 다음과 같습니다.
- **Built for omp** — 패키지에 OMP 키워드가 있습니다
- **Works on omp** — 사용자 한 명 이상이 작동한다고 보고했습니다
- **Broken on omp** — 작동한다는 보고보다 작동하지 않는다는 보고가 더 많습니다
- **Tested by omp packages** — 카탈로그의 자동 테스트를 통과했습니다

### npm 또는 omppackages.com에서 설치하기

```bash
# OMP 플러그인 관리자로 설치 (npm에서 다운로드)
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# 또는 npm으로 OMP 플러그인 디렉터리에 설치
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

각 **확장** 패키지의 `omp.extensions` 매니페스트는 OMPv1이 어떤 TypeScript 파일을 로드할지 알려 줍니다. OMPv1은 Bun으로 `.ts` 파일을 직접 로드하므로 컴파일 단계가 필요 없습니다.

---

## 방법 3: 심볼릭 링크 직접 생성 (개발 및 로컬 사용)

```bash
# 모든 확장 패키지를 사용자 디렉터리에 설치
bash scripts/install.sh user

# 모두 프로젝트 디렉터리에 설치
bash scripts/install.sh project

# 패키지 하나만 설치
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### 스크립트가 하는 일

1. `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` 생성 → `packages/anthropic/`을 가리키는 심볼릭 링크
2. `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` 생성 → `packages/claude-code/`를 가리키는 심볼릭 링크
3. 나머지 **확장** 패키지에도 똑같이 반복합니다(`core` / `harness` 제외)

OMPv1은 이 디렉터리를 찾아 `package.json`의 `omp.extensions` 필드를 읽고 TypeScript 확장 파일을 직접 로드합니다.

### 설치 확인

```bash
# OMP를 시작하고 로드된 확장 확인
omp /extensions

# 또는 디렉터리 확인
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## 방법 4: 소스에서 1회성으로 로드

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## OMPv1이 확장을 로드하는 방법

OMPv1은 **4가지 경로**로 확장을 찾습니다.

| 우선순위 | 출처 | 예시 |
|---|---|---|
| 1 | 자동 탐색(사용자) | `~/.omp/agent/extensions/` |
| 2 | 자동 탐색(프로젝트) | `<cwd>/.omp/extensions/` |
| 3 | 설치된 플러그인 | `~/.omp/plugins/node_modules/` |
| 4 | 명시적 CLI 플래그 | `omp -e /path/to/extension.ts` |

찾은 디렉터리마다 OMPv1은 다음을 수행합니다.
1. `package.json` → `omp.extensions` 배열을 읽습니다(레거시는 `pi.extensions`)
2. 각 항목을 Bun으로 TypeScript 모듈로 로드합니다
3. 내보낸 팩토리 함수에 `ExtensionAPI`를 전달해 호출합니다

**컴파일은 필요 없습니다.** Bun이 런타임에 TypeScript를 네이티브로 처리합니다.

---

## 시스템 요구 사항

### 필수
- **OMPv1** — 설치되어 정상 작동해야 합니다(`omp --version`)
- **Node.js 20+** 또는 **Bun** — TypeScript 실행에 필요합니다

### 선택 (하네스 어댑터용)
- **하네스 CLI / SDK** — 실제 하네스 실행 파일 또는 peer SDK(Claude Code, Codex, `dsh`, `grok` 등)

### 하네스별 요구 사항

| 하네스 패키지 | 필요 항목 |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` / Claude Code |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `GOOGLE_GENAI_API_KEY`(`@google/adk`는 함께 설치됨) |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk`(+ `muse` CLI) |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | `grok` CLI (ACP stdio) |
| `dsh` | `dsh` CLI (ACP stdio) |
| `kimi-code` | `kimi` CLI (ACP stdio) |
| `kiro-harness` | `kiro-cli` (ACP stdio) |
| `kilo-code` | `kilo` CLI (ACP stdio) |
| `mistral-vibe` | `vibe-acp` (Mistral Vibe ACP) |

개발사 SDK는 플러그인과 같은 위치에 설치하세요. 먼저 `cd ~/.omp/plugins`를 실행한 다음 `npm install`을 실행합니다. `claude-code`에는 `ANTHROPIC_API_KEY`도 필요합니다. CLI에 로그인한 것만으로는 충분하지 않습니다.

---

## 설정

### 사용자 수준 설정

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### 프로젝트 수준 설정

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### CLI 플래그

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### 언어

패키지는 도구 이름, 짧은 상태 메시지, 안내문을 원하는 언어로 표시할 수 있습니다. 기본값은 영어입니다. 변경한 뒤에는 OMP를 다시 시작하세요.

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: ko
```

`language`에는 `es`, `pt`, `pt-br`, `zh`, `ja`, `ko`, `de`, `tr` 중 하나를 지정할 수 있습니다. `auto`는 터미널 언어(`LC_ALL`, `LC_MESSAGES`, `LANG`)를 사용합니다. 환경 변수 `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE`로도 똑같이 설정할 수 있습니다. OMP 자체 화면, 설정 설명, 모델에 전달되는 지시문, 배치 결과, 프로바이더가 반환하는 오류는 영어로 유지됩니다.

찾는 언어가 없나요? [요청해 주세요](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml).

---

## 문제 해결

### 확장이 로드되지 않는 경우

1. OMP가 확장을 찾을 수 있는지 확인합니다.
   ```bash
   omp /extensions
   ```
2. 심볼릭 링크나 경로가 올바른지 확인합니다.
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. `omp.extensions` 매니페스트를 확인합니다.
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. 모듈이 `export default function (pi) { … }`를 내보내는지 확인합니다. 라이브러리인 `core`와 `harness`는 의도적으로 내보내지 않습니다.

### TypeScript 오류

OMPv1은 Bun으로 `.ts` 파일을 직접 로드합니다. TypeScript 오류가 보이면 다음을 확인하세요.
- 설치된 OMP가 `@oh-my-pi/pi-coding-agent` peer 의존성을 충족하는지
- 확장 파일이 기본 함수를 내보내는지(default export)

### 하네스를 찾을 수 없는 경우

하네스 어댑터는 PATH에 있는 CLI 실행 파일(ACP 어댑터) 또는 선택적 peer SDK를 확인합니다. 다음 명령으로 확인하세요.
```bash
which claude  # Claude Code
which codex   # Codex
which dsh     # DSH
```

---

## 제거

### 마켓플레이스 플러그인
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### npm 패키지
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### 심볼릭 링크로 설치한 확장
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
