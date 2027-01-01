import { ForgeClient } from "@tryforge/forgescript";
import type { APIEmbed } from "discord.js";
export declare const green: (text: string) => string;
export declare const red: (text: string) => string;
export declare const yellow: (text: string) => string;
export declare const grey: (text: string) => string;
export declare const PASS = "SMOKE:PASS";
export declare const FAIL = "SMOKE:FAIL";
/**
 * The marks that start the line of a case, read back by the runner.
 */
export declare const CHECK_OK = "\u2713";
export declare const CHECK_FAILED = "\u2717";
/**
 * The account of the bot, which the cases expect in their output.
 */
interface IBot {
    id: string;
    name: string;
}
/**
 * The result of running the code of a case.
 */
interface IResult {
    text: string;
    embeds: APIEmbed[];
    errors: string[];
}
/**
 * A live check.
 */
interface ICase {
    /** The id used to select this case in `SMOKE_ONLY`. */
    id: string;
    name: string;
    code: string;
    /** Whether the code is expected to log an error. */
    failing?: true;
    /** Returns the problem or null if the check passed. */
    check: (result: IResult) => string | null;
}
/**
 * Returns the cases listed in `SMOKE_ONLY` or all of them. Exits if a listed case is unknown.
 * @param bot The account of the bot. The runner omits it because it only counts the cases.
 */
export declare function chosen(bot?: IBot): ICase[];
/**
 * Runs the live checks, prints a line for each case and exits. The exit code is 1 if a check failed.
 * @param client The client to run the checks with.
 */
export declare function runSmoke(client: ForgeClient): Promise<void>;
export {};
//# sourceMappingURL=smoke.d.ts.map