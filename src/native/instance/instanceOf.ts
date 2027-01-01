import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { CLASS_KEY, isInstance } from "../../structures"

export default new NativeFunction({
    name: "$instanceOf",
    version: "1.0.0",
    description: "Checks whether a variable holds an instance of a class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable to check",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "class",
            description: "The name of the class to check for",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Boolean,
    execute(ctx, [variable, name]) {
        const value = ctx.getEnvironmentKey(variable)
        if (!isInstance(value)) return this.success(false)

        const classes = ctx.client.classes
        const def = classes.get(value[CLASS_KEY])

        return this.success(def !== null && classes.isA(def, name))
    },
})
