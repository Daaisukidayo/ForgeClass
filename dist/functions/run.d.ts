import { CompiledFunction, Context, Return, ReturnType } from "@tryforge/forgescript";
import { Body, ClassDefinition, IInstance } from "../structures";
import { IFoundMethod } from "../managers";
import { IFoundInstance } from "./lookup";
/**
 * Returns the failure of a finished run or null if it succeeded.
 * A misplaced `$return`, `$break` or `$continue` becomes an error. Other failures are returned unchanged.
 * @param fn The function that ran the code.
 * @param rt The result of the run.
 * @param where The code that ran, for error messages.
 * @param allowReturn Whether the code can use `$return`.
 */
export declare function failureOf(fn: CompiledFunction, rt: Return, where: string, allowReturn?: boolean): Return | null;
/**
 * Checks and converts the args of a method, then runs it with `this` and its params as variables.
 * @param fn The function that runs the method.
 * @param ctx The context of the caller.
 * @param instance The instance to run on, or null for a static method.
 * @param method The method to run.
 * @param args The args to pass to the method.
 */
export declare function runMethod(fn: CompiledFunction, ctx: Context, instance: IInstance | null, method: IFoundMethod, args: string[]): Promise<Return<ReturnType>>;
/**
 * Creates an instance of a class. Runs the field defaults, starting with the topmost parent, then the constructor.
 * @param fn The function that creates the instance.
 * @param ctx The context of the caller.
 * @param def The class to create an instance of.
 * @param args The args to pass to the constructor.
 */
export declare function construct(fn: CompiledFunction, ctx: Context, def: ClassDefinition, args: string[]): Promise<Return<ReturnType>>;
/**
 * Returns the object to read and set a field on. This is the instance, or a draft for the missing fields of a saved
 * instance while its defaults run.
 * @param instance The instance the field belongs to.
 * @param name The name of the field.
 */
export declare function holderOf(instance: IInstance, name: string): Record<string, unknown>;
/**
 * Sets missing fields of a saved instance to their defaults. Fields can be missing if the class got them later.
 * A field whose default fails stays missing, so the next read runs the default again.
 * @param fn The function that reads the instance.
 * @param ctx The context of the caller.
 * @param found The instance with its class.
 */
export declare function fillMissing(fn: CompiledFunction, ctx: Context, { instance, def }: IFoundInstance): Promise<Return<ReturnType>>;
/**
 * Returns the value of an instance field. A field missing from a saved instance gets its default first.
 * A missing hidden field causes an error instead.
 * @param fn The function that reads the field.
 * @param ctx The context of the caller.
 * @param found The instance with its class.
 * @param name The name of the field.
 * @param owner The class that declares the field.
 */
export declare function fieldValue(fn: CompiledFunction, ctx: Context, found: IFoundInstance, name: string, owner: ClassDefinition): Promise<Return<ReturnType>>;
/**
 * Returns the value of a static field, running its default on first use.
 * @param fn The function that reads the field.
 * @param ctx The context of the caller.
 * @param owner The class that declares the field.
 * @param name The name of the field.
 * @param body The default of the field.
 */
export declare function staticOf(fn: CompiledFunction, ctx: Context, owner: ClassDefinition, name: string, body: Body): Promise<Return<ReturnType>>;
//# sourceMappingURL=run.d.ts.map