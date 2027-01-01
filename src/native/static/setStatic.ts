import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"
import { canReach, unreachable } from "../../functions/access"
import { parseValue } from "../../functions/value"

export default new NativeFunction({
    name: "$setStatic",
    version: "1.1.0",
    description: "Sets a static field of a class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "class",
            description: "The name of the class",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "field",
            description: "The name of the static field to set",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "value",
            description: "The new value of the field",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    execute(ctx, [name, field, value]) {
        const def = ctx.client.classes.get(name)
        if (!def) return this.error(ErrorType.UnknownXName, "class", name)

        const member = ctx.client.classes.staticFieldOf(def, field)
        if (!member) return this.customError(`Class "${def.name}" has no static field "${field}"`)
        if (!canReach(ctx, member)) return this.customError(unreachable(member, field))
        if (member.readonly) return this.customError(`Static field "${member.owner.name}.${field}" is readonly`)

        member.owner.statics.set(field, parseValue(value))
        return this.success()
    },
})
