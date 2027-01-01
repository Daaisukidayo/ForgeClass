import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"

export default new NativeFunction({
    name: "$extends",
    version: "1.0.0",
    description: "Sets the parent class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "parent",
            description: "The name of the parent class",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    execute(ctx, [parent]) {
        const def = ctx.class
        if (!def) return this.customError("$extends can only be used inside $class")
        if (!parent.trim()) return this.error(ErrorType.MissingArg, this.data.name, "parent")

        const extended = def.extend(parent)
        if (!extended.ok) return this.customError(extended.reason)

        return this.success()
    },
})
