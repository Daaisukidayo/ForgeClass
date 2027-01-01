import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { reachField } from "../../functions/access"
import { instanceIn } from "../../functions/lookup"
import { valueAt } from "../../functions/nested"
import { fieldValue } from "../../functions/run"
import { toText } from "../../functions/value"

export default new NativeFunction({
    name: "$getField",
    version: "1.0.0",
    description: "Returns a field of an instance",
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
            description: "The name of the field to return",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "keys",
            description: "The keys to traverse inside the field",
            rest: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Unknown,
    async execute(ctx, [variable, name, keys]) {
        const found = instanceIn(ctx, variable)
        if (!found.ok) return this.customError(found.reason)

        const field = reachField(ctx, found.value.def, name)
        if (!field.ok) return this.customError(field.reason)

        const rt = await fieldValue(this, ctx, found.value, name, field.value.owner)
        if (!rt.success) return rt

        return this.success(toText(valueAt(rt.value, keys)) ?? null)
    },
})
