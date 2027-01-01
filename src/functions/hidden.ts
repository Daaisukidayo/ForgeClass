import type { Context } from "@tryforge/forgescript"
import { ClassDefinition } from "../structures"
import { IFoundField, IFoundMethod } from "../managers"
import { frameOf } from "./scope"
import { fail, ok, Result } from "./result"

// A # member is looked up in the class whose code is running, not in the class of the instance

/**
 * Returns the key of a hidden field in `ClassManager.hiddenOf`.
 * No other field gets the same key because field names cannot contain spaces.
 * @param owner The class that declares the field.
 * @param name The name of the field.
 */
export const slotOf = (owner: ClassDefinition, name: string) => `${owner.name} ${name}`

/**
 * Returns the class whose code is running or an error outside of class code.
 */
function runningClass(ctx: Context, name: string): Result<ClassDefinition> {
    const frame = frameOf(ctx)
    return frame ? ok(frame.owner) : fail(`Member "${name}" can only be used inside the methods of its class`)
}

/**
 * Finds a hidden field of the class whose code is running.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the field, including the `#`.
 * @returns The field or an error if it does not exist or the instance is of an unrelated class.
 */
export function hiddenField(ctx: Context, def: ClassDefinition, name: string): Result<IFoundField> {
    const running = runningClass(ctx, name)
    if (!running.ok) return running

    const owner = running.value

    const field = owner.hiddenFields.get(name)
    if (!field) return fail(`Class "${owner.name}" has no field "${name}"`)

    const branded = brand(ctx, owner, def, name)
    return branded.ok ? ok({ ...field, owner, origin: owner }) : branded
}

/**
 * Finds a hidden method of the class whose code is running.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the method, including the `#`.
 * @returns The method or an error if it does not exist or the instance is of an unrelated class.
 */
export function hiddenMethod(ctx: Context, def: ClassDefinition, name: string): Result<IFoundMethod> {
    const running = runningClass(ctx, name)
    if (!running.ok) return running

    const owner = running.value

    const method = owner.hiddenMethods.get(name)
    if (!method) return fail(`Class "${owner.name}" has no method "${name}"`)

    const branded = brand(ctx, owner, def, name)
    return branded.ok ? ok({ ...method, name, owner, origin: owner }) : branded
}

/**
 * Checks if the running code can access a hidden field on an instance.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the field, including the `#`.
 */
export function hasHiddenField(ctx: Context, def: ClassDefinition, name: string) {
    const owner = frameOf(ctx)?.owner
    return !!owner?.hiddenFields.has(name) && ctx.client.classes.isA(def, owner.name)
}

/**
 * Checks if the running code can access a hidden method on an instance.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the method, including the `#`.
 */
export function hasHiddenMethod(ctx: Context, def: ClassDefinition, name: string) {
    const owner = frameOf(ctx)?.owner
    return !!owner?.hiddenMethods.has(name) && ctx.client.classes.isA(def, owner.name)
}

/**
 * Checks that the class of an instance is the owner of a hidden member or extends it.
 */
function brand(ctx: Context, owner: ClassDefinition, def: ClassDefinition, name: string) {
    return ctx.client.classes.isA(def, owner.name)
        ? ok(owner)
        : fail(`Member "${name}" belongs to class "${owner.name}", but the instance is of class "${def.name}"`)
}
