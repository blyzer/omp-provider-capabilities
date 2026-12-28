# Batch replies

Replies of each batch provider, used by `tests/batch-replies.test.ts`.

- **documented**: copied from the provider's documentation, or made from its schema where no example is given. The `note` says which.
- **observed**: received in a live test. Keys, account numbers and empty fields are removed.
- **missing**: the provider shows no example, or does not offer this. The `note` says which.

| Provider | create | status | results | error | cancel |
|---|---|---|---|---|---|
| anthropic | documented | documented | documented | documented | documented |
| cloudflare | documented | documented | documented, observed | missing | missing |
| mistral | documented | documented | documented | documented | documented |
| openai | documented | documented | documented | missing | documented |
| openrouter | documented | documented | documented | observed | documented |
| qwen | documented | documented | documented | missing | documented |
| together | documented | documented | documented | missing | documented |
| xai | documented | documented | documented | missing | documented |

`status` is the reply to a status check, `error` a refusal to create a batch, and `cancel` the reply to a cancel request.

Replace a reply only with a newer one, and change its date. When the documentation and a live reply differ, keep both and support both.
