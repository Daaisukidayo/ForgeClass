import type { Context } from "@tryforge/forgescript"
import type { IFoundField, IFoundMethod } from "../managers"
import { ClassDefinition, CONSTRUCTOR, IInstance, isHidden } from "../structures"
import { hiddenField } from "./hidden"
import { fail, ok, Result } from "./result"
import { frameOf } from "./scope"

/**
 * Checks if the running code can access a member.
 * Private members are accessible only from the class that declares them.
 * Protected ones are accessible from the topmost class that declares them and from its children.
 * @param ctx The context of the running code.
 * @param member The member to access.
 */
export function canReach(ctx: Context, { owner, origin, access }: IFoundField | IFoundMethod) {
    if (access === "public") return true

    const running = frameOf(ctx)?.owner
    if (!running) return false

    return access === "private" ? running.name === owner.name : ctx.client.classes.isA(running, origin.name)
}

/**
 * Returns the error message for a member that the running code cannot access.
 * @param member The member that was accessed.
 * @param name The name of the member.
 */
export const unreachable = ({ owner, access }: IFoundField | IFoundMethod, name: string) =>
    `Cannot access ${access} member "${owner.name}.${name}"`

/**
 * Finds an instance field that the running code can access, including hidden fields.
 * @param ctx The context of the running code.
 * @param def The class of the instance.
 * @param name The name of the field.
 * @returns The field or an error if it does not exist or is not accessible.
 */
export function reachField(ctx: Context, def: ClassDefinition, name: string): Result<IFoundField> {
    if (isHidden(name)) return hiddenField(ctx, def, name)

    const field = ctx.client.classes.fieldOf(def, name)
    if (!field) return fail(`Class "${def.name}" has no field "${name}"`)

    return canReach(ctx, field) ? ok(field) : fail(unreachable(field, name))
}

/**
 * Checks if the running code can set the readonly fields of an instance.
 * Only its constructors can, each until it ends. Code left in `$setTimeout` or `$async` cannot after that.
 * @param ctx The context of the running code.
 * @param instance The instance to change.
 */
export function canWrite(ctx: Context, instance: IInstance) {
    const frame = frameOf(ctx)
    return frame?.method === CONSTRUCTOR && frame.instance === instance && !frame.ended
}
