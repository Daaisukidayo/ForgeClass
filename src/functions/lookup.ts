import type { Context } from "@tryforge/forgescript"
import { ClassDefinition, CLASS_KEY, IInstance, isInstance } from "../structures"
import { fail, ok, Result } from "./result"

/**
 * An instance found in a variable, with its class.
 */
export interface IFoundInstance {
    instance: IInstance
    def: ClassDefinition
}

/**
 * Finds the instance in a variable.
 * @param ctx The context to read the variable from.
 * @param variable The name of the variable.
 * @returns The instance with its class or an error if there is no instance or its class is not declared.
 */
export function instanceIn(ctx: Context, variable: string): Result<IFoundInstance> {
    const value = ctx.getEnvironmentKey(variable)
    if (!isInstance(value)) return fail(`Variable "${variable}" does not hold a class instance`)

    const def = ctx.client.classes.get(value[CLASS_KEY])
    if (!def) return fail(`Variable "${variable}" holds an instance of unknown class "${value[CLASS_KEY]}"`)

    return ok({ instance: value, def })
}
