import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { CLASS_KEY, isHidden } from "../../structures"
import { canWrite, reachField } from "../../functions/access"
import { slotOf } from "../../functions/hidden"
import { instanceIn } from "../../functions/lookup"
import { setAt } from "../../functions/nested"
import { fieldValue, holderOf } from "../../functions/run"
import { parseValue } from "../../functions/value"

export default new NativeFunction({
    name: "$setField",
    version: "1.0.0",
    description: "Sets a field of an instance",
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
            description: "The name of the field to set",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "keys;value",
            description: "The keys to traverse inside the field, with the new value at the end",
            rest: true,
            required: true,
            type: ArgType.String,
        },
    ],
    async execute(ctx, [variable, name, args]) {
        const found = instanceIn(ctx, variable)
        if (!found.ok) return this.customError(found.reason)
        const { instance, def } = found.value

        if (name === CLASS_KEY)
            return this.customError(`Cannot change field "${CLASS_KEY}" because it holds the class name`)

        const field = reachField(ctx, def, name)
        if (!field.ok) return this.customError(field.reason)
        const { owner, readonly } = field.value

        if (readonly && !canWrite(ctx, instance)) return this.customError(`Field "${owner.name}.${name}" is readonly`)

        const value = parseValue(args.at(-1)!)
        const keys = args.slice(0, -1)

        if (keys.length) {
            const rt = await fieldValue(this, ctx, found.value, name, owner)
            if (!rt.success) return rt

            const set = setAt(rt.value, keys, value, `${owner.name}.${name}`)
            return set.ok ? this.success() : this.customError(set.reason)
        }

        if (isHidden(name)) ctx.client.classes.hiddenOf(instance).set(slotOf(owner, name), value)
        else holderOf(instance, name)[name] = value

        return this.success()
    },
})
