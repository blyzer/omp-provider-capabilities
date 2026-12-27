# Security policy

## Report a vulnerability

Please do not open a public issue. Use GitHub's private form instead: **Security** tab, **Report a vulnerability**.

If that button is missing, open an issue that only asks for a private contact, without any details of the problem.

Include the package and its version, your operating system and OMP version, the steps to reproduce it, and what an attacker could gain. Remove API keys, prompts and results first.

This project is maintained in spare time, so there is no guaranteed response time. You will be credited in the fix if you want to be.

## Supported versions

Only the latest version of each package on npm gets security fixes.

## What counts

For example:

- A project you open can turn on automatic approval in the Copilot or Muse Code tools.
- An API key ends up in a log, a file, an error message, or a request to the wrong host.
- Text from a model or a provider runs a command or changes a setting without approval.

Problems in OMP itself, in an agent's own program or in a provider's API belong to those projects.

## Good to know

- `.batch-store.json` holds the prompts and results of your batches in plain text. Keep it out of version control.
- Setting `copilot.permissions` or `museCodeHarness.permissions` to `approve` approves every request in all your projects. On macOS and Windows, a project's `.env` can still turn it on in one case: OMP is started inside that project, works in another folder, and the `.env` points to a configuration outside the project.
- The free models in `anonymous-providers` send your prompts to third parties. They are off by default.
