import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { CONSTRUCTOR, isHidden } from "../../structures"
import { canReach } from "../../functions/access"
import { hasHiddenMethod } from "../../functions/hidden"
import { instanceIn } from "../../functions/lookup"

export default new NativeFunction({
    name: "$hasMethod",
    version: "1.2.0",
    description: "Checks whether an instance has a method",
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
            description: "The name of the method to check",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Boolean,
    execute(ctx, [variable, method]) {
        const classes = ctx.client.classes

        const found = instanceIn(ctx, variable)
        if (!found.ok) return this.customError(found.reason)

        const { def } = found.value

        if (isHidden(method)) return this.success(hasHiddenMethod(ctx, def, method))

        const member = method === CONSTRUCTOR ? null : classes.findMethod(def, method)
        return this.success(member !== null && canReach(ctx, member))
    },
})
