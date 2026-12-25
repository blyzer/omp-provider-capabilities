#!/usr/bin/env bash
#
# Publish omp-provider-capabilities packages to npm.
#
# This script publishes every package below to the npm registry.
# OMPv1 extensions load as .ts files directly, so npm publish is
# optional — it's only needed for distribution via npm install.
#
# Prerequisites:
#   - Logged in to npm: `npm login`
#   - npm token configured for @omp-provider-capabilities scope
#
# Usage:
#   bash scripts/publish.sh          # Dry run — shows what would be published
#   bash scripts/publish.sh publish  # Publish all packages to npm
#   bash scripts/publish.sh publish harness  # Publish only the harness package
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PACKAGES_DIR="$REPO_DIR/packages"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Every package under packages/, dependencies first.
PACKAGES=(
  "core"
  "anthropic"
  "openai"
  "xai"
  "openrouter"
  "qwen"
  "together"
  "mistral"
  "cloudflare"
  "harness"
  "deepseek"
  "devin"
  "google"
  "junie"
  "kilo"
  "kimi"
  "kiro"
  "meta"
  "copilot"
  "claude-code"
  "codex"
  "google-adk"
  "muse-code-harness"
  "opencode-harness"
  "grok-build"
  "dsh"
  "kimi-code"
  "kiro-harness"
  "kilo-code"
  "mistral-vibe"
  "anonymous-providers"
)

usage() {
  echo -e "${BLUE}omp-provider-capabilities Publisher${NC}"
  echo ""
  echo "Publish packages to npm registry."
  echo ""
  echo "Usage: $0 [command] [package]"
  echo ""
  echo "Commands:"
  echo "  publish  - Publish packages to npm"
  echo "  dry-run  - Show what would be published (default)"
  echo ""
  echo "Packages:"
  echo "  all      - All packages (default)"
  for pkg in "${PACKAGES[@]}"; do
    echo "  $pkg   - @omp-provider-capabilities/$pkg"
  done
  echo ""
  echo "Examples:"
  echo "  $0                    # Dry run, all packages"
  echo "  $0 publish            # Publish all packages"
  echo "  $0 publish harness    # Publish only harness"
  echo ""
}

check_prerequisites() {
  # In CI, use NPM_TOKEN instead of interactive login
  if [ -n "${NPM_TOKEN:-}" ]; then
    echo -e "${GREEN}✓${NC} Using NPM_TOKEN for authentication (CI mode)"
    npm config set //registry.npmjs.org/:_authToken "$NPM_TOKEN"
    return 0
  fi

  # Check npm login
  if ! npm whoami &>/dev/null; then
    echo -e "${RED}Error:${NC} Not logged in to npm. Run 'npm login' first."
    exit 1
  fi

  echo -e "${GREEN}✓${NC} Logged in as: $(npm whoami)"
}

publish_package() {
  local pkg="$1"
  local pkg_dir="$PACKAGES_DIR/$pkg"

  if [ ! -d "$pkg_dir" ]; then
    echo -e "  ${RED}✗${NC} Package '$pkg' not found"
    return 1
  fi

  local pkg_name
  pkg_name=$(cd "$pkg_dir" && node -p "require('./package.json').name")
  local pkg_version
  pkg_version=$(cd "$pkg_dir" && node -p "require('./package.json').version")

  echo ""
  echo -e "${BLUE}Publishing:${NC} $pkg_name@$pkg_version"

  # Check if already published
  local existing_version
  existing_version=$(npm view "$pkg_name@$pkg_version" version 2>/dev/null || echo "")

  if [ "$existing_version" = "$pkg_version" ]; then
    echo -e "  ${YELLOW}⚠${NC} Version $pkg_version already published, skipping"
    return 0
  fi

  # Publish
  cd "$pkg_dir"
  npm publish --access public 2>&1 | while IFS= read -r line; do
    echo "  $line"
  done

  if [ $? -eq 0 ]; then
    echo -e "  ${GREEN}✓${NC} Published $pkg_name@$pkg_version"
  else
    echo -e "  ${RED}✗${NC} Failed to publish $pkg_name"
    return 1
  fi

  cd "$REPO_DIR"
}

dry_run_package() {
  local pkg="$1"
  local pkg_dir="$PACKAGES_DIR/$pkg"

  if [ ! -d "$pkg_dir" ]; then
    echo -e "  ${RED}✗${NC} Package '$pkg' not found"
    return 1
  fi

  local pkg_name
  pkg_name=$(cd "$pkg_dir" && node -p "require('./package.json').name")
  local pkg_version
  pkg_version=$(cd "$pkg_dir" && node -p "require('./package.json').version")

  # Check latest published version
  local latest
  latest=$(npm view "$pkg_name" version 2>/dev/null || echo "not published")

  echo -e "  ${BLUE}$pkg_name${NC} — v$pkg_version (latest: $latest)"

  # Like publish_package, skip what is on npm already
  if [ "$(npm view "$pkg_name@$pkg_version" version 2>/dev/null || true)" = "$pkg_version" ]; then
    return 0
  fi

  # npm checks and packs the package, and uploads nothing. This needs no login.
  if (cd "$pkg_dir" && npm publish --dry-run --access public 2>&1 | sed 's/^/    /'); then
    echo -e "  ${GREEN}✓${NC} Would publish $pkg_name@$pkg_version"
  else
    echo -e "  ${RED}✗${NC} npm would not publish $pkg_name@$pkg_version"
    return 1
  fi
}

main() {
  local command="${1:-dry-run}"
  local package="${2:-all}"

  case "$command" in
    -h|--help|help)
      usage
      exit 0
      ;;
    publish)
      check_prerequisites

      if [ "$package" = "all" ]; then
        echo -e "${GREEN}Publishing all packages to npm...${NC}"
        for pkg in "${PACKAGES[@]}"; do
          publish_package "$pkg"
        done
        echo ""
        echo -e "${GREEN}All packages published successfully!${NC}"
        echo ""
        echo "Packages will appear on omppackages.com within 30 minutes."
        echo ""
        echo "To install in OMPv1, users can now run:"
        echo "  omp plugin install @omp-provider-capabilities/harness"
        echo "  npm install @omp-provider-capabilities/core @omp-provider-capabilities/harness"
        echo ""
        echo "Or browse omppackages.com to discover and install all packages."
      else
        publish_package "$package"
      fi
      ;;
    dry-run|*)
      echo -e "${BLUE}Dry Run — Packages to Publish${NC}"
      echo ""

      for pkg in "${PACKAGES[@]}"; do
        if [ "$package" = "all" ] || [ "$package" = "$pkg" ]; then
          dry_run_package "$pkg"
        fi
      done

      echo ""
      echo "To publish, run:"
      echo "  $0 publish"
      echo ""
      ;;
  esac
}

main "$@"
