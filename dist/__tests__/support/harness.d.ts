import { ForgeClient } from "@tryforge/forgescript";
import { ForgeClass } from "../..";
/**
 * The result of running code.
 */
export interface IRun {
    /** The output of the code, or null if it failed. */
    output: string | null;
    /** The errors logged by the code. */
    errors: string[];
    /** The variables after the run. */
    env: Record<string, unknown>;
}
/**
 * A client stub with ForgeClass that runs code without Discord.
 */
export declare class TestBot {
    readonly ext: ForgeClass;
    readonly client: ForgeClient;
    /** The warnings logged while loading, except those about function overrides. */
    readonly warnings: string[];
    /**
     * Creates a new test bot. Only the first one loads the functions of ForgeScript because all bots share them.
     * @param ext The extension to test.
     */
    constructor(ext?: ForgeClass);
    /**
     * Runs code and collects the errors it logs.
     * @param code The code to run.
     * @param env The variables to run the code with.
     */
    run(code: string, env?: Record<string, unknown>): Promise<IRun>;
}
/**
 * The bot shared by all tests.
 */
export declare const bot: TestBot;
/**
 * Runs code that must succeed.
 * @param code The code to run.
 * @param env The variables to run the code with.
 * @returns The output of the code.
 */
export declare function output(code: string, env?: Record<string, unknown>): Promise<string | null>;
/**
 * Runs code that must fail with exactly one error.
 * @param code The code to run.
 * @param env The variables to run the code with.
 * @returns The message of the error.
 */
export declare function failure(code: string, env?: Record<string, unknown>): Promise<string>;
/**
 * Runs code that must succeed and parses its output as JSON.
 * @param code The code to run.
 * @param env The variables to run the code with.
 */
export declare function json(code: string, env?: Record<string, unknown>): Promise<any>;
//# sourceMappingURL=harness.d.ts.map