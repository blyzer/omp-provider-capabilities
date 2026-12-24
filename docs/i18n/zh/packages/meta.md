# @omp-provider-capabilities/meta

导出 `MetaAgentSDK`，供你在自己的代码中用 Meta 的 Muse 模型运行多轮工具调用循环。

OMPv1 的模型目录已收录 Muse 模型，在 OMP 中聊天不需要本包。

## 使用方法

- API 密钥通过构造函数传入：`new MetaAgentSDK(apiKey)`。该类不读取环境变量。
- 通过 `model` 指定模型；留空时使用 `muse-spark-1.3`。
- 运行结果中的 `result.history` 可以传给下一次运行。
- `package.json` 声明了设置 `agentSdk.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 限制

- 本包不注册任何 OMP 工具。
- 要控制 Muse Code 编码代理，请安装 [muse-code-harness](muse-code-harness.md)。

## 安装

```sh
omp plugin install @omp-provider-capabilities/meta
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/meta/README.md)
