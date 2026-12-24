# @omp-provider-capabilities/anonymous-providers

通过 `registerProvider` 在 OMPv1 中原生注册无需账号的免费模型。不需要代理服务器、网关进程，也不保存凭据。**每个提供商都默认关闭，需要你主动开启。**

## 提供商

| 提供商 | 注册名 | 模型 | 限制 |
|---|---|---|---|
| Kilo Gateway 免费模型 | `kilo-anon` | 实时获取；只列出标记为 `isFree: true` 且输出文本的模型 | 按 IP 地址限流，未公布具体数值；免费模型列表几小时内就可能变化 |
| AI Horde | `aihorde-anon` | 实时获取；只列出上下文至少为 16,000 个 token 的文本模型 | 队列优先级最低；志愿者节点随时可能上线或离线 |
| LLM7 | `llm7-anon` | 无 | **已阻止**：无法核实其匿名服务的政策、隐私和第三方客户端条款 |

## 开启提供商

使用环境变量：

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Kilo 免费模型
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

或者写入配置文件：

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

只有布尔值 `true` 有效，其他任何值（包括字符串 `"yes"`）都视为关闭。更改在下次启动 OMP 时生效。

## 选择模型

```sh
omp --model kilo-anon/kilo-auto/free
```

在 OMP 19.0.1 中，`omp --model kilo-anon/<id>` 找不到 id 中含有冒号的模型，例如以 `:free` 结尾的模型。请改用上面的 `kilo-anon/kilo-auto/free`，或者在会话中用 `/model` 选择模型。

## 开启前请注意

- **不要发送个人信息或机密内容。** 每次启动 OMP 后，第一个会话开始时会显示已开启提供商的隐私提示。
- **Kilo** 会记录请求，并可能将其用于训练。根据其[条款](https://kilo.ai/terms)，它可以使用你发送的内容（包括源代码）来改进服务。其中的 NVIDIA 免费模型仅供试用，不得用于个人或机密数据。
- **AI Horde** 会把提示词发送给志愿者运行的节点，并收集提示词和 IP 地址。请阅读其[条款](https://aihorde.net/terms)和[隐私政策](https://aihorde.net/privacy)：禁止用于加密货币以及有利于警察部门的用途，用户年龄必须超过 13 岁。

## 行为保证

- 不会从免费模型转到付费模型：只列出提供商自己标记为免费的模型。
- 获取模型列表失败时会报错，OMPv1 会保留已缓存的列表（24 小时），不会用空列表覆盖它。
- 不会覆盖你在 `models.yml` 中已有的提供商；名称或连接重复的条目会被跳过。

## 安装

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它，请使用上面的命令按名称安装。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/anonymous-providers/README.md)
