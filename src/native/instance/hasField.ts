import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { isHidden } from "../../structures"
import { canReach } from "../../functions/access"
import { hasHiddenField } from "../../functions/hidden"
import { instanceIn } from "../../functions/lookup"

export default new NativeFunction({
    name: "$hasField",
    version: "1.0.0",
    description: "Checks whether an instance has a field",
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
            name: "field",
            description: "The name of the field to check",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Boolean,
    execute(ctx, [variable, field]) {
        const classes = ctx.client.classes

        const found = instanceIn(ctx, variable)
        if (!found.ok) return this.customError(found.reason)

        const { def } = found.value

        if (isHidden(field)) return this.success(hasHiddenField(ctx, def, field))

        const member = classes.fieldOf(def, field)
        return this.success(member !== null && canReach(ctx, member))
    },
})
