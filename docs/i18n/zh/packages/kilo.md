# @omp-provider-capabilities/kilo

导出 `KiloAgentSDK`，供你在自己的代码中用 Kilo 网关运行多轮工具调用循环。通过该网关可以访问 60 多个提供商的 500 多个模型。

OMPv1 的模型目录已收录 Kilo，在 OMP 中聊天不需要本包。

## 使用方法

- API 密钥通过构造函数传入：`new KiloAgentSDK(apiKey)`。该类不读取环境变量。
- 通过 `model` 指定模型；留空时使用 `kilo-auto/efficient`。
- 运行结果中的 `result.history` 可以传给下一次运行。
- `package.json` 声明了设置 `agentSdk.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 限制

- 本包不注册任何 OMP 工具。
- 要控制 Kilo Code 编码代理，请安装 [kilo-code](kilo-code.md)。
- 要使用无需账号的 Kilo 免费模型，请参阅 [anonymous-providers](anonymous-providers.md)。

## 安装

```sh
omp plugin install @omp-provider-capabilities/kilo
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/kilo/README.md)
