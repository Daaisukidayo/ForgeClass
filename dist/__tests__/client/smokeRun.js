"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_child_process_1 = require("node:child_process");
const node_path_1 = require("node:path");
const node_util_1 = require("node:util");
const smoke_1 = require("./smoke");
const BOT = (0, node_path_1.join)(__dirname, "client.js");
const TIMEOUT = 60_000;
/**
 * Whether to print all bot output as it arrives instead of only after a failure.
 */
const VERBOSE = process.env.SMOKE_VERBOSE === "1";
/**
 * Whether to redraw the current status in place, which only a terminal supports.
 */
const LIVE = !VERBOSE && process.stdout.isTTY;
/**
 * Returns the time passed since a timestamp as text.
 */
const elapsed = (since) => `${Math.round((Date.now() - since) / 1000)}s`;
/**
 * Clears the status line, so that other output can take its place.
 */
function clearStatus() {
    if (LIVE)
        process.stdout.write("\r\u001b[2K");
}
/**
 * Draws the number of finished cases and the elapsed time.
 */
function drawStatus({ startedAt, total, passed, failed }) {
    const done = passed + failed;
    clearStatus();
    process.stdout.write((0, smoke_1.grey)(`… ${done ? `${done}/${total} cases` : "logging in"} ${elapsed(startedAt)}`));
}
/**
 * Prints the line of a finished case and collects the other output.
 */
function record(run, line) {
    const text = (0, node_util_1.stripVTControlCharacters)(line).trim();
    const ok = text.startsWith(`${smoke_1.CHECK_OK} `);
    if (ok || text.startsWith(`${smoke_1.CHECK_FAILED} `)) {
        run[ok ? "passed" : "failed"]++;
        clearStatus();
        console.log(line);
        return;
    }
    if (VERBOSE)
        console.log(line);
    if (text === smoke_1.PASS || text === smoke_1.FAIL) {
        run.matched = text;
        return;
    }
    run.log.push(line);
    if (text.includes("[ERROR]"))
        run.warnings.push(text);
}
/**
 * Runs the bot until it exits.
 * @param run The run that collects the output.
 * @returns What went wrong or null if every case passed.
 */
function check(run) {
    return new Promise((resolve) => {
        const bot = (0, node_child_process_1.spawn)(process.execPath, [BOT], {
            env: {
                ...process.env,
                // Node warns when both color variables are set
                ...(process.env.NO_COLOR ? {} : { FORCE_COLOR: "1" }),
                SMOKE: "1",
            },
            stdio: ["ignore", "pipe", "pipe"],
        });
        let timedOut = false;
        const guard = setTimeout(() => {
            timedOut = true;
            bot.kill();
            // Force termination if the bot ignores the shutdown request
            setTimeout(() => bot.kill("SIGKILL"), 5000).unref();
        }, TIMEOUT);
        for (const stream of [bot.stdout, bot.stderr]) {
            // A line may span two output chunks
            let rest = "";
            stream.setEncoding("utf8");
            stream.on("data", (chunk) => {
                const lines = (rest + chunk).split(/\r?\n/);
                rest = lines.pop() ?? "";
                for (const line of lines)
                    record(run, line);
            });
            stream.on("end", () => {
                if (rest)
                    record(run, rest);
            });
        }
        bot.on("error", (err) => record(run, (0, smoke_1.red)(String(err.stack))));
        // Unlike "exit", "close" waits for the remaining output
        bot.on("close", (code) => {
            clearTimeout(guard);
            if (timedOut)
                resolve(`The live check timed out after ${TIMEOUT / 1000}s.`);
            else if (run.matched === smoke_1.FAIL)
                resolve("The live check failed.");
            else if (run.matched !== smoke_1.PASS || code !== 0)
                resolve("The bot stopped before it could report.");
            else
                resolve(null);
        });
    });
}
/**
 * Runs the live checks, prints a report and exits. The exit code is 1 if the run failed.
 */
async function main() {
    const run = {
        startedAt: Date.now(),
        total: (0, smoke_1.chosen)().length,
        passed: 0,
        failed: 0,
        warnings: [],
        log: [],
        matched: null,
    };
    const redraw = LIVE ? setInterval(() => drawStatus(run), 250) : undefined;
    const problem = await check(run);
    clearInterval(redraw);
    clearStatus();
    if (problem)
        console.log((0, smoke_1.red)(`\n${problem}`));
    if (!VERBOSE && problem && run.log.length) {
        console.log((0, smoke_1.grey)("--- bot output ---"));
        for (const line of run.log)
            console.log(line);
    }
    else if (!VERBOSE) {
        for (const line of run.warnings)
            console.log((0, smoke_1.yellow)(line));
    }
    const skipped = run.total - run.passed - run.failed;
    const counts = [`${run.passed} passed`];
    if (run.failed)
        counts.push(`${run.failed} failed`);
    if (skipped)
        counts.push(`${skipped} not run`);
    console.log(`\n${(problem ? smoke_1.red : smoke_1.green)(counts.join(", "))} ${(0, smoke_1.grey)(`in ${elapsed(run.startedAt)}`)}`);
    process.exit(problem ? 1 : 0);
}
void main();
//# sourceMappingURL=smokeRun.js.map