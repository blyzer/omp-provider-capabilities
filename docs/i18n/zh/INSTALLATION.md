# 安装指南

## 快速开始

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

将 **18 个推广扩展** 软链到 `~/.omp/agent/extensions/`。  
`core` 与 `harness` 是**库**。空壳包装与 Antigravity **不会**安装（OMPv1 原生 / 已弃用——见 `19-native-first-cutover.md`）。

## Marketplace

```bash
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

## npm + omppackages.com

```bash
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code
```

## Native-first 规则

外部代理使用厂商官方 SDK/API；优先 OMPv1 原生能力（Advisor、web_search、auth、目录、Antigravity）。

更多：[README](README.md) · [切换说明](../../research/provider-capabilities/19-native-first-cutover.md)
