import { CompiledFunction, Context, Return, ReturnType } from "@tryforge/forgescript";
import { Body, IParam } from "../structures";
import type { IParamData } from "../types";
import { Result } from "./result";
/**
 * The input used to declare a param: its name or its data with a compiled default.
 */
export type ParamInput = string | (Omit<IParamData, "default"> & {
    default?: Body;
});
/**
 * Validates the params of a method and fills in the omitted options.
 * @param inputs The params to declare, in order.
 * @returns The declared params or an error for the first invalid one.
 */
export declare function toParams(inputs: ParamInput[]): Result<IParam[]>;
/**
 * Returns the minimum and maximum number of args a method takes.
 * @param params The params of the method.
 */
export declare function arityOf(params: IParam[]): {
    min: number;
    max: number;
};
/**
 * Converts the args given for a param. A rest param gets an array of all of them.
 * @param fn The function that runs the method.
 * @param ctx The context of the caller.
 * @param param The param to convert the args for.
 * @param args The remaining args, starting with the one for this param.
 * @param where The method for error messages.
 */
export declare function argOf(fn: CompiledFunction, ctx: Context, param: IParam, args: string[], where: string): Promise<Return<ReturnType>>;
/**
 * Converts text to the type of a param, the way ForgeScript converts the args of its own functions.
 * `String` and an empty optional arg are returned unchanged, while `Instance` is read from the variable with that name.
 * Dates and bigints are returned as text.
 * @param fn The function that runs the method.
 * @param ctx The context to resolve the value in.
 * @param param The param to convert the text for.
 * @param text The text to convert.
 * @param where The method for error messages.
 */
export declare function convert(fn: CompiledFunction, ctx: Context, param: IParam, text: string, where: string): Promise<Return>;
//# sourceMappingURL=params.d.ts.map