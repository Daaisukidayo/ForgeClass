import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { CONSTRUCTOR, isHidden } from "../../structures"
import { canReach, unreachable } from "../../functions/access"
import { hiddenMethod } from "../../functions/hidden"
import { instanceIn } from "../../functions/lookup"
import { runMethod } from "../../functions/run"

export default new NativeFunction({
    name: "$callMethod",
    version: "1.0.0",
    description: "Calls a method of an instance",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable holding the instance",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "method",
            description: "The name of the method to call",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "args",
            description: "The args to call the method with",
            rest: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Unknown,
    async execute(ctx, [variable, name, args]) {
        const classes = ctx.client.classes

        const found = instanceIn(ctx, variable)
        if (!found.ok) return this.customError(found.reason)
        const { instance, def } = found.value

        if (name === CONSTRUCTOR) {
            return this.customError(
                "The constructor can only be called with $new, or with $super in the constructor of a child class"
            )
        }

        let method

        if (isHidden(name)) {
            const found = hiddenMethod(ctx, def, name)
            if (!found.ok) return this.customError(found.reason)
            method = found.value
        } else {
            method = classes.findMethod(def, name)

            if (!method) {
                return this.customError(
                    classes.staticMethodOf(def, name)
                        ? `Method "${def.name}.${name}" is static and must be called with $callStatic`
                        : `Class "${def.name}" has no method "${name}"`
                )
            }
            if (!canReach(ctx, method)) return this.customError(unreachable(method, name))
        }

        const rt = await runMethod(this, ctx, instance, method, args)
        if (!rt.success) return rt

        return this.success(rt.value)
    },
})
