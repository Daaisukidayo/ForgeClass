import { ArgType, NativeFunction } from "@tryforge/forgescript"

export default new NativeFunction({
    name: "$deleteClass",
    version: "1.0.0",
    description: "Deletes a class, returns bool",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "class",
            description: "The name of the class to delete",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Boolean,
    execute(ctx, [name]) {
        const deleted = ctx.client.classes.delete(name)
        if (!deleted.ok) return this.customError(deleted.reason)

        return this.success(deleted.value)
    },
})
