import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"

export default new NativeFunction({
    name: "$classFields",
    version: "1.0.0",
    description: "Returns the public fields of a class as a JSON array",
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
    output: ArgType.Json,
    execute(ctx, [name]) {
        const classes = ctx.client.classes

        const def = classes.get(name)
        if (!def) return this.error(ErrorType.UnknownXName, "class", name)

        return this.successJSON(classes.fieldNamesOf(def))
    },
})
