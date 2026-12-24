# @omp-provider-capabilities/deepseek

导出 `DeepSeekAgentSDK`，供你在自己的代码中用 DeepSeek 模型运行多轮工具调用循环。

OMPv1 已原生支持 DeepSeek API 的流式传输，在 OMP 中聊天不需要本包。

## 使用方法

- API 密钥通过构造函数传入：`new DeepSeekAgentSDK(apiKey)`。该类不读取环境变量。
- 通过 `model` 指定模型；留空时使用 `deepseek-v4-pro`。
- 运行结果中的 `result.history` 可以传给下一次运行。
- `package.json` 声明了设置 `agentSdk.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 限制

- 本包不注册任何 OMP 工具。
- 要控制 DeepSeek Harness（DSH）编码代理，请安装 [dsh](dsh.md)。

## 安装

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/deepseek/README.md)
