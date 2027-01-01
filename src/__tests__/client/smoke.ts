import { Compiler, Context, ForgeClient, Interpreter, Logger } from "@tryforge/forgescript"
import type { APIEmbed } from "discord.js"

/**
 * Creates a function that colors terminal text unless `NO_COLOR` is set.
 * @param codes The ANSI codes of the style.
 */
const paint = (codes: string) => (text: string) => (process.env.NO_COLOR ? text : `\u001b[${codes}m${text}\u001b[0m`)

export const green = paint("32")
export const red = paint("31")
export const yellow = paint("33")
export const grey = paint("90")

export const PASS = "SMOKE:PASS"
export const FAIL = "SMOKE:FAIL"

/**
 * The marks that start the line of a case, read back by the runner.
 */
export const CHECK_OK = "✓"
export const CHECK_FAILED = "✗"

/**
 * The account of the bot, which the cases expect in their output.
 */
interface IBot {
    id: string
    name: string
}

/**
 * The result of running the code of a case.
 */
interface IResult {
    text: string
    embeds: APIEmbed[]
    errors: string[]
}

/**
 * A live check.
 */
interface ICase {
    /** The id used to select this case in `SMOKE_ONLY`. */
    id: string

    name: string

    code: string

    /** Whether the code is expected to log an error. */
    failing?: true

    /** Returns the problem or null if the check passed. */
    check: (result: IResult) => string | null
}

/**
 * Creates a check that compares the output with the expected text.
 */
function says(expected: string) {
    return ({ text }: IResult) =>
        text === expected ? null : `gave ${JSON.stringify(text)}, expected ${JSON.stringify(expected)}`
}

/**
 * Returns all live checks.
 */
function cases(bot: IBot): ICase[] {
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
            code:
                "$class[Card;$field[title;Hello]$method[show;$title[$getField[this;title]]$description[from $username[$authorID]]]]" +
                "$new[c;Card]$callMethod[c;show]",
            check: ({ embeds }) => {
                const embed = embeds[0]

                if (embed?.title !== "Hello") return `the embed's title is ${JSON.stringify(embed?.title)}`
                return embed.description === `from ${bot.name}`
                    ? null
                    : `the embed reads ${JSON.stringify(embed.description)}`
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
            check: ({ errors }) =>
                /Member "#owner" can only be used inside the methods of its class/.test(errors[0] ?? "")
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
            check: ({ errors }) =>
                /is not of type.*User/.test(errors[0] ?? "") ? null : `failed with ${JSON.stringify(errors)}`,
        },
        {
            id: "break",
            name: "stops a $break from leaving a method",
            code: "$class[Shop;$method[buy;$break]]$new[s;Shop]$loop[2;$callMethod[s;buy]]",
            failing: true,
            check: ({ errors }) =>
                /Cannot use \$break outside of a loop in method "Shop\.buy"/.test(errors[0] ?? "")
                    ? null
                    : `failed with ${JSON.stringify(errors)}`,
        },
    ]
}

/**
 * Returns the cases listed in `SMOKE_ONLY` or all of them. Exits if a listed case is unknown.
 * @param bot The account of the bot. The runner omits it because it only counts the cases.
 */
export function chosen(bot: IBot = { id: "", name: "" }) {
    const all = cases(bot)

    const only = process.env.SMOKE_ONLY?.split(",")
        .map((id) => id.trim())
        .filter(Boolean)

    if (!only?.length) return all

    const unknown = only.filter((id) => !all.some((test) => test.id === id))
    if (unknown.length) {
        console.error(
            red(`No case called "${unknown.join(", ")}". Pick from: ${all.map((test) => test.id).join(", ")}`)
        )
        process.exit(1)
    }

    return all.filter((test) => only.includes(test.id))
}

/**
 * Runs code as the bot without sending anything to Discord.
 */
async function execute(client: ForgeClient, code: string): Promise<IResult> {
    const errors: string[] = []
    const error = Logger.error

    Logger.error = (...parts: unknown[]) => void errors.push(parts.map(String).join(" "))

    try {
        const ctx = new Context({
            client,
            data: Compiler.compile(code),
            command: null,
            environment: {},
            obj: { author: client.user } as never,
            doNotSend: true,
            redirectErrorsToConsole: true,
        })
        const text = await Interpreter.run(ctx)

        return { text: text?.trim() ?? "", embeds: ctx.container.embeds.map((embed) => embed.toJSON()), errors }
    } finally {
        Logger.error = error
    }
}

/**
 * Runs the live checks, prints a line for each case and exits. The exit code is 1 if a check failed.
 * @param client The client to run the checks with.
 */
export async function runSmoke(client: ForgeClient) {
    let passed = true

    for (const test of chosen({ id: client.user.id, name: client.user.username })) {
        let problem: string | null

        try {
            const result = await execute(client, test.code)
            problem = !test.failing && result.errors.length ? `failed: ${result.errors[0]}` : test.check(result)
        } catch (err) {
            problem = err instanceof Error ? err.message : String(err)
        }

        if (problem) passed = false

        // The runner reads one line per case
        const reason = problem ? `: ${problem.replace(/\s+/g, " ")}` : ""
        console.log(`${problem ? red(CHECK_FAILED) : green(CHECK_OK)} ${test.id.padEnd(16)} ${test.name}${reason}`)
    }

    await client.destroy()

    // Exiting before the write finishes could cut off the output
    process.stdout.write(`${passed ? green(PASS) : red(FAIL)}\n`, () => process.exit(passed ? 0 : 1))
}
