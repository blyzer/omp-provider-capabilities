#!/usr/bin/env bash
#
# Install omp-provider-capabilities extensions into OMPv1.
#
# Usage:
#   bash scripts/install.sh              # Interactive mode
#   bash scripts/install.sh user         # Install to ~/.omp/agent/extensions/
#   bash scripts/install.sh project      # Install to ./.omp/extensions/
#   bash scripts/install.sh all user     # Install all extension packages to user directory
#   bash scripts/install.sh anthropic user
#   bash scripts/install.sh claude-code user
#
# OMPv1 loads extensions as TypeScript files directly — no compilation needed.
# This script creates symlinks so the extensions always point to the source.
#
# Library-only packages (core, harness) are NOT symlinked here — they load as
# dependencies of the extension packages via node_modules / workspace links.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PACKAGES_DIR="$REPO_DIR/packages"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# OMP directories
OMP_USER_DIR="$HOME/.omp/agent/extensions"
OMP_PROJECT_DIR="./.omp/extensions"

# Installable OMPv1 extension packages (have export default factories).
# core and harness are libraries only — excluded on purpose.
PACKAGES=(
  "anthropic"
  "openai"
  "xai"
  "openrouter"
  "qwen"
  "together"
  "mistral"
  "cloudflare"
  "google"
  "deepseek"
  "devin"
  "meta"
  "kimi"
  "kiro"
  "kilo"
  "junie"
  "claude-code"
  "codex"
  "antigravity"
  "copilot"
  "muse-code-harness"
  "opencode-harness"
  "grok-build"
  "dsh"
  "kimi-code"
  "kiro-harness"
  "kilo-code"
)

# Package descriptions
declare -A PACKAGE_DESC
PACKAGE_DESC[anthropic]="Anthropic provider (batch, Advisor, Tool Search)"
PACKAGE_DESC[openai]="OpenAI provider (batch, server-side tools)"
PACKAGE_DESC[xai]="xAI provider (batch, agentic tools)"
PACKAGE_DESC[openrouter]="OpenRouter provider (batch, server tools)"
PACKAGE_DESC[qwen]="Qwen/Alibaba provider (batch)"
PACKAGE_DESC[together]="Together AI provider (batch)"
PACKAGE_DESC[mistral]="Mistral provider (batch, Agents API)"
PACKAGE_DESC[cloudflare]="Cloudflare Workers AI provider (async batch)"
PACKAGE_DESC[google]="Google provider (Agent SDK wrapper)"
PACKAGE_DESC[deepseek]="DeepSeek provider (Agent SDK wrapper)"
PACKAGE_DESC[devin]="Devin provider (Agent SDK wrapper)"
PACKAGE_DESC[meta]="Meta provider (Agent SDK wrapper)"
PACKAGE_DESC[kimi]="Kimi provider (Agent SDK wrapper)"
PACKAGE_DESC[kiro]="Kiro provider (Agent SDK wrapper)"
PACKAGE_DESC[kilo]="Kilo provider (Agent SDK wrapper)"
PACKAGE_DESC[junie]="Junie provider (BYOK / Mellum metadata)"
PACKAGE_DESC[claude-code]="Claude Code harness adapter"
PACKAGE_DESC[codex]="OpenAI Codex harness adapter"
PACKAGE_DESC[antigravity]="Google Antigravity harness adapter"
PACKAGE_DESC[copilot]="GitHub Copilot harness adapter"
PACKAGE_DESC[muse-code-harness]="Meta Muse Code harness adapter"
PACKAGE_DESC[opencode-harness]="OpenCode harness adapter"
PACKAGE_DESC[grok-build]="Grok Build ACP harness adapter"
PACKAGE_DESC[dsh]="DeepSeek DSH ACP harness adapter"
PACKAGE_DESC[kimi-code]="Kimi Code ACP harness adapter"
PACKAGE_DESC[kiro-harness]="Kiro ACP harness adapter"
PACKAGE_DESC[kilo-code]="Kilo Code ACP harness adapter"

usage() {
  echo -e "${BLUE}omp-provider-capabilities Installer${NC}"
  echo ""
  echo "Install OMPv1 extensions via symlinks to source packages."
  echo "Libraries core and harness are not installed as extensions."
  echo ""
  echo "Usage: $0 [package] [mode]"
  echo ""
  echo "Packages:"
  echo "  all          - Install all extension packages (default)"
  for pkg in "${PACKAGES[@]}"; do
    echo "  $pkg         - ${PACKAGE_DESC[$pkg]}"
  done
  echo ""
  echo "Modes:"
  echo "  user         - Install to ~/.omp/agent/extensions/"
  echo "  project      - Install to ./.omp/extensions/ (current directory)"
  echo ""
  echo "Examples:"
  echo "  $0 user                 # All packages, user-level"
  echo "  $0 anthropic user       # Only anthropic, user-level"
  echo "  $0 claude-code project  # Only claude-code, project-level"
  echo "  $0 all project          # All packages, project-level"
  echo ""
}

install_package() {
  local pkg="$1"
  local target_dir="$2"
  local pkg_dir="$PACKAGES_DIR/$pkg"

  if [ ! -d "$pkg_dir" ]; then
    echo -e "  ${RED}✗${NC} Package '$pkg' not found at $pkg_dir"
    return 1
  fi

  local link_name="$target_dir/@omp-provider-capabilities-$pkg"
  local link_dir="$(dirname "$link_name")"

  # Create parent directory if needed
  mkdir -p "$link_dir"

  # Create symlink
  if [ -L "$link_name" ] || [ -d "$link_name" ]; then
    rm -rf "$link_name"
  fi

  ln -s "$pkg_dir" "$link_name"
  echo -e "  ${GREEN}✓${NC} $pkg → $link_name"
}

install_mode() {
  local packages=("$@")
  local target_dir

  if [ "${#packages[@]}" -eq 1 ] && [[ "${packages[0]}" == "user" || "${packages[0]}" == "project" ]]; then
    # Only mode specified, install all packages
    local mode="${packages[0]}"
    packages=("${PACKAGES[@]}")
    if [ "$mode" == "user" ]; then
      target_dir="$OMP_USER_DIR"
    else
      target_dir="$(pwd)/$OMP_PROJECT_DIR"
    fi
  elif [ "${#packages[@]}" -eq 2 ]; then
    local pkg="${packages[0]}"
    local mode="${packages[1]}"

    if [ "$pkg" == "all" ]; then
      packages=("${PACKAGES[@]}")
    else
      packages=("$pkg")
    fi

    if [ "$mode" == "user" ]; then
      target_dir="$OMP_USER_DIR"
    else
      target_dir="$(pwd)/$OMP_PROJECT_DIR"
    fi
  else
    echo -e "${RED}Error:${NC} Invalid arguments"
    usage
    exit 1
  fi

  # Create target directory
  mkdir -p "$target_dir"

  echo -e "${BLUE}Installing to:${NC} $target_dir"
  echo ""

  for pkg in "${packages[@]}"; do
    install_package "$pkg" "$target_dir"
  done

  echo ""
  echo -e "${GREEN}Installation complete!${NC}"
  echo ""
  echo "To use these extensions in OMPv1:"
  echo ""
  if [[ "$target_dir" == "$HOME"* ]]; then
    echo "  1. Extensions are installed user-level — they will auto-load in all OMP sessions"
    echo "  2. Or explicitly load: omp -e '$target_dir/@omp-provider-capabilities-anthropic/src/index.ts'"
  else
    echo "  1. Extensions are installed project-level — they will auto-load in this project"
    echo "  2. Or explicitly load: omp -e '$target_dir/@omp-provider-capabilities-anthropic/src/index.ts'"
  fi
  echo ""
  echo "To verify installation, run:"
  echo "  omp /extensions"
  echo ""
}

is_known_package() {
  local needle="$1"
  for pkg in "${PACKAGES[@]}"; do
    if [ "$pkg" == "$needle" ]; then
      return 0
    fi
  done
  return 1
}

# Main
case "${1:-}" in
  -h|--help|help)
    usage
    exit 0
    ;;
  user|project)
    install_mode "$1"
    ;;
  all)
    install_mode "${@:2}"
    ;;
  "")
    # Default: install all to user directory
    echo -e "${YELLOW}No arguments provided. Installing all packages to user directory.${NC}"
    echo ""
    install_mode "all" "user"
    ;;
  *)
    if is_known_package "$1"; then
      install_mode "${@}"
    else
      echo -e "${RED}Unknown package: $1${NC}"
      echo ""
      usage
      exit 1
    fi
    ;;
esac
