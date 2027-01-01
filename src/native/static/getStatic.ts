import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"
import { canReach, unreachable } from "../../functions/access"
import { staticOf } from "../../functions/run"
import { toText } from "../../functions/value"

export default new NativeFunction({
    name: "$getStatic",
    version: "1.1.0",
    description: "Returns a static field of a class",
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
            description: "The name of the static field to return",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Unknown,
    async execute(ctx, [name, field]) {
        const def = ctx.client.classes.get(name)
        if (!def) return this.error(ErrorType.UnknownXName, "class", name)

        const member = ctx.client.classes.staticFieldOf(def, field)
        if (!member) return this.customError(`Class "${def.name}" has no static field "${field}"`)
        if (!canReach(ctx, member)) return this.customError(unreachable(member, field))

        const rt = await staticOf(this, ctx, member.owner, field, member.body)
        if (!rt.success) return rt

        return this.success(toText(rt.value) ?? null)
    },
})
