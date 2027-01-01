import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { fieldsOf } from "../../structures"
import { canReach } from "../../functions/access"
import { instanceIn } from "../../functions/lookup"
import { fillMissing } from "../../functions/run"

export default new NativeFunction({
    name: "$instanceFields",
    version: "1.0.0",
    description: "Returns the fields of an instance as a JSON object",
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
    ],
    output: ArgType.Json,
    async execute(ctx, [variable]) {
        const found = instanceIn(ctx, variable)
        if (!found.ok) return this.customError(found.reason)
        const { instance, def } = found.value

        const filled = await fillMissing(this, ctx, found.value)
        if (!filled.success) return filled

        const shown = Object.entries(fieldsOf(instance)).filter(([name]) => {
            const member = ctx.client.classes.fieldOf(def, name)
            return !member || canReach(ctx, member)
        })

        return this.successJSON(Object.fromEntries(shown))
    },
})
