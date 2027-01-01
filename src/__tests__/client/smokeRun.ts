import { spawn } from "node:child_process"
import { join } from "node:path"
import { stripVTControlCharacters } from "node:util"
import { CHECK_FAILED, CHECK_OK, chosen, FAIL, green, grey, PASS, red, yellow } from "./smoke"

const BOT = join(__dirname, "client.js")

const TIMEOUT = 60_000

/**
 * Whether to print all bot output as it arrives instead of only after a failure.
 */
const VERBOSE = process.env.SMOKE_VERBOSE === "1"

/**
 * Whether to redraw the current status in place, which only a terminal supports.
 */
const LIVE = !VERBOSE && process.stdout.isTTY

/**
 * The output collected from the bot.
 */
interface IRun {
    startedAt: number

    /** The number of cases the bot should report. */
    total: number

    passed: number
    failed: number

    /** The errors logged outside of the cases. */
    warnings: string[]

    /** All other output of the bot. */
    log: string[]

    /** The sentinel printed by the bot, or null if it stopped without one. */
    matched: string | null
}

/**
 * Returns the time passed since a timestamp as text.
 */
const elapsed = (since: number) => `${Math.round((Date.now() - since) / 1000)}s`

/**
 * Clears the status line, so that other output can take its place.
 */
function clearStatus() {
    if (LIVE) process.stdout.write("\r\u001b[2K")
}

/**
 * Draws the number of finished cases and the elapsed time.
 */
function drawStatus({ startedAt, total, passed, failed }: IRun) {
    const done = passed + failed
    clearStatus()
    process.stdout.write(grey(`… ${done ? `${done}/${total} cases` : "logging in"} ${elapsed(startedAt)}`))
}

/**
 * Prints the line of a finished case and collects the other output.
 */
function record(run: IRun, line: string) {
    const text = stripVTControlCharacters(line).trim()
    const ok = text.startsWith(`${CHECK_OK} `)

    if (ok || text.startsWith(`${CHECK_FAILED} `)) {
        run[ok ? "passed" : "failed"]++
        clearStatus()
        console.log(line)
        return
    }

    if (VERBOSE) console.log(line)
    if (text === PASS || text === FAIL) {
        run.matched = text
        return
    }

    run.log.push(line)
    if (text.includes("[ERROR]")) run.warnings.push(text)
}

/**
 * Runs the bot until it exits.
 * @param run The run that collects the output.
 * @returns What went wrong or null if every case passed.
 */
function check(run: IRun) {
    return new Promise<string | null>((resolve) => {
        const bot = spawn(process.execPath, [BOT], {
            env: {
                ...process.env,
                // Node warns when both color variables are set
                ...(process.env.NO_COLOR ? {} : { FORCE_COLOR: "1" }),
                SMOKE: "1",
            },
            stdio: ["ignore", "pipe", "pipe"],
        })

        let timedOut = false

        const guard = setTimeout(() => {
            timedOut = true
            bot.kill()
            // Force termination if the bot ignores the shutdown request
            setTimeout(() => bot.kill("SIGKILL"), 5000).unref()
        }, TIMEOUT)

        for (const stream of [bot.stdout, bot.stderr]) {
            // A line may span two output chunks
            let rest = ""

            stream.setEncoding("utf8")
            stream.on("data", (chunk: string) => {
                const lines = (rest + chunk).split(/\r?\n/)
                rest = lines.pop() ?? ""
                for (const line of lines) record(run, line)
            })
            stream.on("end", () => {
                if (rest) record(run, rest)
            })
        }

        bot.on("error", (err) => record(run, red(String(err.stack))))

        // Unlike "exit", "close" waits for the remaining output
        bot.on("close", (code) => {
            clearTimeout(guard)

            if (timedOut) resolve(`The live check timed out after ${TIMEOUT / 1000}s.`)
            else if (run.matched === FAIL) resolve("The live check failed.")
            else if (run.matched !== PASS || code !== 0) resolve("The bot stopped before it could report.")
            else resolve(null)
        })
    })
}

/**
 * Runs the live checks, prints a report and exits. The exit code is 1 if the run failed.
 */
async function main() {
    const run: IRun = {
        startedAt: Date.now(),
        total: chosen().length,
        passed: 0,
        failed: 0,
        warnings: [],
        log: [],
        matched: null,
    }

    const redraw = LIVE ? setInterval(() => drawStatus(run), 250) : undefined
    const problem = await check(run)
    clearInterval(redraw)
    clearStatus()

    if (problem) console.log(red(`\n${problem}`))

    if (!VERBOSE && problem && run.log.length) {
        console.log(grey("--- bot output ---"))
        for (const line of run.log) console.log(line)
    } else if (!VERBOSE) {
        for (const line of run.warnings) console.log(yellow(line))
    }

    const skipped = run.total - run.passed - run.failed
    const counts = [`${run.passed} passed`]
    if (run.failed) counts.push(`${run.failed} failed`)
    if (skipped) counts.push(`${skipped} not run`)

    console.log(`\n${(problem ? red : green)(counts.join(", "))} ${grey(`in ${elapsed(run.startedAt)}`)}`)

    process.exit(problem ? 1 : 0)
}

void main()
