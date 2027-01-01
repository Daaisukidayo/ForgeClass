import type { Context } from "@tryforge/forgescript";
import { ClassDefinition, IInstance } from "../structures";
import { Result } from "./result";
/**
 * An instance found in a variable, with its class.
 */
export interface IFoundInstance {
    instance: IInstance;
    def: ClassDefinition;
}
/**
 * Finds the instance in a variable.
 * @param ctx The context to read the variable from.
 * @param variable The name of the variable.
 * @returns The instance with its class or an error if there is no instance or its class is not declared.
 */
export declare function instanceIn(ctx: Context, variable: string): Result<IFoundInstance>;
//# sourceMappingURL=lookup.d.ts.map