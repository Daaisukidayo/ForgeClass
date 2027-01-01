# Contributing to ForgeClass

Contributions are welcome. Use the `dev` branch for development and target `dev` when opening a pull request.

## Reporting Bugs

Include the following details in your issue.

- ForgeClass, ForgeScript and Node.js versions.
- The smallest `$class` or class file that reproduces the problem.
- Expected behavior, actual output and relevant errors. Remove tokens.

## Development Setup

Use **Node.js 22.13+ on the 22.x line or Node.js 24+** for the development tools. ForgeClass itself supports Node.js 22.12 and later.

```bash
git clone --branch dev https://github.com/Daaisukidayo/ForgeClass.git
cd ForgeClass
npm ci
```

| Command | Description |
|---|---|
| `npm test` | Compiles TypeScript and runs the test suite. |
| `npm run lint` | Checks `src` with ESLint and Prettier. |
| `npm run tidy` | Applies ESLint fixes and formats `src` with Prettier. |
| `npm run build` | Builds `dist` without tests or build tools. Runs before publishing. |
| `npm run compile` | Rebuilds `dist` with tests and build tools. |
| `npm run generate` | Regenerates the documentation, metadata and distribution from a compiled `dist`. Part of `docgen` and `commit`, which compile the source first. |
| `npm run docgen` | Runs `tidy`, recompiles the project and regenerates `docs` and `metadata`. Asks whether the source links in `docs` lead to `dev` or `main`. |
| `npm pack --dry-run` | Lists the contents of the current npm package without publishing it. |
| `npm run client` | Starts the [test bot](#discord-tests). |
| `npm run smoke` | Runs the [live checks](#discord-tests). |

## Project Structure

| Path | Purpose |
|---|---|
| `src/native` | Native functions grouped by `class`, `definition`, `instance` and `static`. |
| `src/structures` | The `ForgeClass` extension, `ClassDefinition`, instances, compiled code and `CustomClass`. |
| `src/managers` | `ClassManager`, the registry behind `client.classes`. |
| `src/functions` | Shared helpers for running methods, access checks, parameters and values. |
| `src/properties` | The properties that `$classInfo` returns. |
| `src/__tests__` | Test suites, the shared harness and the Discord test bot. |
| `src/@build` and `src/docgen.ts` | Commit tooling, documentation and metadata generation. The scripts in `src/@build` are copies of the ForgeTimers ones. |
| `guides` | The function reference. TypeDoc adds it to `docs`. |

## Adding Native Functions

1. Create a file in `src/native/<group>` and export a single `NativeFunction` as the default export. Use [hasField.ts](src/native/instance/hasField.ts) or [getStatic.ts](src/native/static/getStatic.ts) as a starting point. The extension loads native functions automatically.
2. Start the name with `$`. Omit `version` in new functions. `npm run docgen` adds the version from `package.json`. Preserve the original version when updating an existing function.
3. Declare each argument as an object with one key per line, in the order `name`, `description`, `rest`, `required`, `type`, `enum`. Omit `required` for optional arguments. Do not use the `Arg` helpers.
4. Start a description with a verb and leave out the final period, e.g. `"Returns the parent class name"`. End the description of an action that returns a boolean with `, returns bool`, e.g. `"Deletes a class, returns bool"`. A check does not need it, e.g. `"Checks whether a class exists"`.
5. Access the registry through `ctx.client.classes`. Find an instance with `instanceIn()` from [lookup.ts](src/functions/lookup.ts).
6. Use ForgeScript's own error when its text fits, e.g. `this.error(ErrorType.UnknownXName, "class", name)` for an unknown class or `ErrorType.MissingArg` for an empty required argument. Otherwise return `this.customError()` with one full sentence and leave out the final period. Put names in double quotes and say what they are, e.g. `Field "Bag.note" is not an object or an array`. Include any advice in the same sentence, e.g. `Method "Counter.bump" is static and must be called with $callStatic`. Avoid `check` on string arguments because its error says that the value "is not of type String".
7. Add the function to the [functions guide](guides/functions.md).

### Compatibility

Keep ForgeClass compatible with every ForgeScript 2.x release from **2.7.0** on. Check any new ForgeScript calls against that version. CI compiles against the lockfile and tests the compiled code with 2.7.0, the latest release and the `dev` branch. A failure on `dev` does not fail the workflow.

## Testing

Run `npm test` for the full suite. To run one compiled suite after editing the source, use

```bash
npm run compile
node --test dist/__tests__/instance.test.js
```

Compiled tests and build tools in `dist` are committed to Git. The npm package excludes them through `files` in [package.json](package.json).

### Writing Tests

Add coverage for changes in behavior. Tests use `node:test` and the [shared harness](src/__tests__/support/harness.ts).

```ts
import assert from "node:assert/strict"
import { beforeEach, it } from "node:test"
import { bot, failure, output } from "./support/harness"

beforeEach(() => bot.ext.classes.clear())

it("returns what the method returns", async () => {
    await output("$class[A;$method[m;$return[ok]]]")
    assert.equal(await output("$new[a;A]$callMethod[a;m]"), "ok")
})
```

- `output(code)` runs the code and fails the test on any error.
- `failure(code)` expects exactly one error and returns its message.
- `json(code)` parses the output as JSON.

Write the code on one line or join the lines with `+`. A line break inside a method's code ends up in its output.

### Discord Tests

For behavior that requires Discord, add a case to [smoke.ts](src/__tests__/client/smoke.ts). Enable the Message Content intent for the test bot. Both `npm run client` and `npm run smoke` read `TOKEN` from the process environment or a local `.env` file next to `package.json`.

```dotenv
TOKEN=your_bot_token
```

The smoke runner starts the bot without its `eval` command and runs every case. The bot logs in to Discord but posts nothing.

| Variable | Purpose |
|---|---|
| `SMOKE_ONLY` | Comma-separated case ids, e.g. `embed,param`. |
| `SMOKE_VERBOSE` | Set to `1` to print all bot output as it arrives. By default, a passing run shows only `[ERROR]` lines and a failed one shows everything at the end. |

## Code Style

- Use four spaces, no semicolons, a print width of 120 and ES5 trailing commas. Run `npm run tidy` before staging changes.
- Give every class, function, method and exported type a multi-line JSDoc comment. The extension class `ForgeClass` itself, the members of `interface ForgeClient` and the scripts in `src/@build` need none. Start with a verb for functions and methods (`Returns`, `Checks if`) and with a noun for classes and types (`The name of the class.`). Describe the parameters and the result with `@param` and `@returns` where they add information. Fields and properties take a one-line comment, except obvious ones like `name` or `owner`. Use `//` comments only to explain why, starting with a capital letter and without a final period.
- Write the [README](README.md) and the [functions guide](guides/functions.md) for bot authors who already know ForgeScript. Describe what ForgeClass adds or does differently and leave out other extensions. Keep development commands and internals in this file.

## Pull Requests

1. Run `npm run lint` and `npm test`.
2. Run `npm run docgen` and commit the generated files together with the source. CI fails if `dist`, `docs` or `metadata` is out of date. It also checks the contents of the npm package.
3. Describe the changes that a ForgeClass user will notice.
4. Raise the minor version for new functions or options and the patch version for fixes.

## Maintainer Commands

**`npm run commit` creates a commit from all changes in the working tree and pushes it.** Review `git status` first, because the script also adds unstaged and untracked files. It formats and compiles the source, asks for the message and the branch, and switches to that branch if needed. Then it generates `dist`, `docs` and `metadata` and updates the changelog. Source links in `docs` lead to `main` if you commit to `main`, otherwise to `dev`. If a step before the commit fails, the script restores the changelog and the staged files and switches back to the previous branch. Formatted and generated files stay changed. Don't edit files while it runs.

If only the push fails, the commit is already made. Run `git push -u origin <branch>` to retry the push.

The commit message becomes the changelog entry by default. The `--hide` flag omits the entry. The default push destination is `dev`.

## License

Contributions are licensed under [LGPL-3.0-or-later](LICENSE).
