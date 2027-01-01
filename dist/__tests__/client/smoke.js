"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHECK_FAILED = exports.CHECK_OK = exports.FAIL = exports.PASS = exports.grey = exports.yellow = exports.red = exports.green = void 0;
exports.chosen = chosen;
exports.runSmoke = runSmoke;
const forgescript_1 = require("@tryforge/forgescript");
/**
 * Creates a function that colors terminal text unless `NO_COLOR` is set.
 * @param codes The ANSI codes of the style.
 */
const paint = (codes) => (text) => (process.env.NO_COLOR ? text : `\u001b[${codes}m${text}\u001b[0m`);
exports.green = paint("32");
exports.red = paint("31");
exports.yellow = paint("33");
exports.grey = paint("90");
exports.PASS = "SMOKE:PASS";
exports.FAIL = "SMOKE:FAIL";
/**
 * The marks that start the line of a case, read back by the runner.
 */
exports.CHECK_OK = "✓";
exports.CHECK_FAILED = "✗";
/**
 * Creates a check that compares the output with the expected text.
 */
function says(expected) {
    return ({ text }) => text === expected ? null : `gave ${JSON.stringify(text)}, expected ${JSON.stringify(expected)}`;
}
/**
 * Returns all live checks.
 */
function cases(bot) {
    return [
        {
            id: "file-class",
            name: "runs a class added before login, asking Discord for a name",
            code: "$new[p;Profile]$callMethod[p;name]",
            check: says(bot.name),
        },
        {
            id: "id",
            name: "keeps the ID a field default got from Discord exact",
            code: "$new[p;Profile]$getField[p;id]",
            check: says(bot.id),
        },
        {
            id: "fields",
            name: "changes a field across calls",
            code: "$new[p;Profile]$callMethod[p;earn;50]|$callMethod[p;earn;25]",
            check: says("50|75"),
        },
        {
            id: "embed",
            name: "builds an embed inside a method",
            code: "$class[Card;$field[title;Hello]$method[show;$title[$getField[this;title]]$description[from $username[$authorID]]]]" +
                "$new[c;Card]$callMethod[c;show]",
            check: ({ embeds }) => {
                const embed = embeds[0];
                if (embed?.title !== "Hello")
                    return `the embed's title is ${JSON.stringify(embed?.title)}`;
                return embed.description === `from ${bot.name}`
                    ? null
                    : `the embed reads ${JSON.stringify(embed.description)}`;
            },
        },
        {
            id: "inherit",
            name: "calls the parent's method through $super",
            code: "$class[Base;$method[who;base]]$class[Child;$extends[Base]$method[who;$super[who] and child]]$new[c;Child]$callMethod[c;who]",
            check: says("base and child"),
        },
        {
            id: "json",
            name: "brings an instance back from its JSON",
            code: "$new[p;Profile]$let[x;$callMethod[p;earn;10]]$jsonLoad[q;$env[p]]$callMethod[q;earn;5]",
            check: says("15"),
        },
        {
            id: "private",
            name: "fills a # field from Discord, and reads it in a method",
            code: "$new[p;Profile]$callMethod[p;owner]",
            check: says(bot.name),
        },
        {
            id: "private-hidden",
            name: "keeps # fields out of the instance's JSON",
            code: "$new[p;Profile]$env[p]",
            check: ({ text }) => (text.includes("#owner") ? `the JSON shows it: ${text}` : null),
        },
        {
            id: "private-outside",
            name: "refuses a # field outside its class",
            code: "$new[p;Profile]$getField[p;#owner]",
            failing: true,
            check: ({ errors }) => /Member "#owner" can only be used inside the methods of its class/.test(errors[0] ?? "")
                ? null
                : `failed with ${JSON.stringify(errors)}`,
        },
        {
            id: "param",
            name: "turns an ID into a user with $param",
            code: `$class[Who;$method[name;$return[$env[u;username]];$param[u;User]]]$new[w;Who]$callMethod[w;name;${bot.id}]`,
            check: says(bot.name),
        },
        {
            id: "param-unknown",
            name: "refuses an ID that is no user",
            code: "$class[Who;$method[name;$return[$env[u;username]];$param[u;User]]]$new[w;Who]$callMethod[w;name;1]",
            failing: true,
            check: ({ errors }) => /is not of type.*User/.test(errors[0] ?? "") ? null : `failed with ${JSON.stringify(errors)}`,
        },
        {
            id: "break",
            name: "stops a $break from leaving a method",
            code: "$class[Shop;$method[buy;$break]]$new[s;Shop]$loop[2;$callMethod[s;buy]]",
            failing: true,
            check: ({ errors }) => /Cannot use \$break outside of a loop in method "Shop\.buy"/.test(errors[0] ?? "")
                ? null
                : `failed with ${JSON.stringify(errors)}`,
        },
    ];
}
/**
 * Returns the cases listed in `SMOKE_ONLY` or all of them. Exits if a listed case is unknown.
 * @param bot The account of the bot. The runner omits it because it only counts the cases.
 */
function chosen(bot = { id: "", name: "" }) {
    const all = cases(bot);
    const only = process.env.SMOKE_ONLY?.split(",")
        .map((id) => id.trim())
        .filter(Boolean);
    if (!only?.length)
        return all;
    const unknown = only.filter((id) => !all.some((test) => test.id === id));
    if (unknown.length) {
        console.error((0, exports.red)(`No case called "${unknown.join(", ")}". Pick from: ${all.map((test) => test.id).join(", ")}`));
        process.exit(1);
    }
    return all.filter((test) => only.includes(test.id));
}
/**
 * Runs code as the bot without sending anything to Discord.
 */
async function execute(client, code) {
    const errors = [];
    const error = forgescript_1.Logger.error;
    forgescript_1.Logger.error = (...parts) => void errors.push(parts.map(String).join(" "));
    try {
        const ctx = new forgescript_1.Context({
            client,
            data: forgescript_1.Compiler.compile(code),
            command: null,
            environment: {},
            obj: { author: client.user },
            doNotSend: true,
            redirectErrorsToConsole: true,
        });
        const text = await forgescript_1.Interpreter.run(ctx);
        return { text: text?.trim() ?? "", embeds: ctx.container.embeds.map((embed) => embed.toJSON()), errors };
    }
    finally {
        forgescript_1.Logger.error = error;
    }
}
/**
 * Runs the live checks, prints a line for each case and exits. The exit code is 1 if a check failed.
 * @param client The client to run the checks with.
 */
async function runSmoke(client) {
    let passed = true;
    for (const test of chosen({ id: client.user.id, name: client.user.username })) {
        let problem;
        try {
            const result = await execute(client, test.code);
            problem = !test.failing && result.errors.length ? `failed: ${result.errors[0]}` : test.check(result);
        }
        catch (err) {
            problem = err instanceof Error ? err.message : String(err);
        }
        if (problem)
            passed = false;
        // The runner reads one line per case
        const reason = problem ? `: ${problem.replace(/\s+/g, " ")}` : "";
        console.log(`${problem ? (0, exports.red)(exports.CHECK_FAILED) : (0, exports.green)(exports.CHECK_OK)} ${test.id.padEnd(16)} ${test.name}${reason}`);
    }
    await client.destroy();
    // Exiting before the write finishes could cut off the output
    process.stdout.write(`${passed ? (0, exports.green)(exports.PASS) : (0, exports.red)(exports.FAIL)}\n`, () => process.exit(passed ? 0 : 1));
}
//# sourceMappingURL=smoke.js.map