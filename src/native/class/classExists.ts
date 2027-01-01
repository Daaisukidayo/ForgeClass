import { ArgType, NativeFunction } from "@tryforge/forgescript"

export default new NativeFunction({
    name: "$classExists",
    version: "1.0.0",
    description: "Checks whether a class exists",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "class",
            description: "The name of the class to check",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Boolean,
    execute(ctx, [name]) {
        return this.success(ctx.client.classes.has(name))
    },
})
