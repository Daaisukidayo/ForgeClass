import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"

export default new NativeFunction({
    name: "$classParent",
    version: "1.0.0",
    description: "Returns the parent class name",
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
    ],
    output: ArgType.String,
    execute(ctx, [name]) {
        const def = ctx.client.classes.get(name)
        if (!def) return this.error(ErrorType.UnknownXName, "class", name)

        return this.success(def.parent)
    },
})
