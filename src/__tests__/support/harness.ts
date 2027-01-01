import assert from "node:assert/strict"
import { Compiler, Context, ForgeClient, FunctionManager, Interpreter, Logger } from "@tryforge/forgescript"
import { ForgeClass } from "../.."

/**
 * The result of running code.
 */
export interface IRun {
    /** The output of the code, or null if it failed. */
    output: string | null

    /** The errors logged by the code. */
    errors: string[]

    /** The variables after the run. */
    env: Record<string, unknown>
}

let nativesLoaded = false

/**
 * A client stub with ForgeClass that runs code without Discord.
 */
export class TestBot {
    public readonly client: ForgeClient

    /** The warnings logged while loading, except those about function overrides. */
    public readonly warnings: string[] = []

    /**
     * Creates a new test bot. Only the first one loads the functions of ForgeScript because all bots share them.
     * @param ext The extension to test.
     */
    public constructor(public readonly ext = new ForgeClass()) {
        this.client = {
            options: { extensions: [ext] },
            canRespondToBots: () => true,
            getExtension: () => ext,
        } as unknown as ForgeClient

        const warn = Logger.warn

        Logger.warn = (...args: unknown[]) => {
            const text = args.map(String).join(" ")
            if (!text.includes("Attempted to override")) this.warnings.push(text)
        }

        try {
            ext.init(this.client)

            if (!nativesLoaded) {
                FunctionManager.loadNative()
                nativesLoaded = true
            }
        } finally {
            Logger.warn = warn
        }
    }

    /**
     * Runs code and collects the errors it logs.
     * @param code The code to run.
     * @param env The variables to run the code with.
     */
    public async run(code: string, env: Record<string, unknown> = {}): Promise<IRun> {
        const errors: string[] = []
        const error = Logger.error

        Logger.error = (...args: unknown[]) => void errors.push(args.map(String).join(" "))

        try {
            const output = await Interpreter.run(
                new Context({
                    client: this.client,
                    data: Compiler.compile(code),
                    command: null,
                    obj: {},
                    doNotSend: true,
                    redirectErrorsToConsole: true,
                    environment: env,
                } as never)
            )

            return { output, errors, env }
        } finally {
            Logger.error = error
        }
    }
}

/**
 * The bot shared by all tests.
 */
export const bot = new TestBot()

/**
 * Runs code that must succeed.
 * @param code The code to run.
 * @param env The variables to run the code with.
 * @returns The output of the code.
 */
export async function output(code: string, env?: Record<string, unknown>) {
    const run = await bot.run(code, env)
    assert.deepEqual(run.errors, [], `${code} failed`)

    return run.output
}

/**
 * Runs code that must fail with exactly one error.
 * @param code The code to run.
 * @param env The variables to run the code with.
 * @returns The message of the error.
 */
export async function failure(code: string, env?: Record<string, unknown>) {
    const run = await bot.run(code, env)
    assert.equal(run.errors.length, 1, `${code} was expected to fail`)
    assert.equal(run.output, null, "a failed command sends nothing")

    return run.errors[0]
}

/**
 * Runs code that must succeed and parses its output as JSON.
 * @param code The code to run.
 * @param env The variables to run the code with.
 */
export async function json(code: string, env?: Record<string, unknown>) {
    return JSON.parse((await output(code, env)) ?? "null")
}
