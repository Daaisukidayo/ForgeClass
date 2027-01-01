import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"
import { checkName } from "../../functions/checkName"
import { construct } from "../../functions/run"

export default new NativeFunction({
    name: "$new",
    version: "1.0.0",
    description: "Creates an instance of a class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable to store the instance in",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "class",
            description: "The name of the class",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "args",
            description: "The args to call the constructor with",
            rest: true,
            type: ArgType.String,
        },
    ],
    async execute(ctx, [variable, name, args]) {
        if (!variable) return this.error(ErrorType.MissingArg, this.data.name, "variable")

        const checked = checkName(variable, "a variable name")
        if (!checked.ok) return this.customError(checked.reason)
        if (variable === "this")
            return this.customError(`Cannot use "this" as a variable name because it holds the instance`)

        const classes = ctx.client.classes

        const def = classes.get(name)
        if (!def) return this.error(ErrorType.UnknownXName, "class", name)

        const built = await construct(this, ctx, def, args)
        if (!built.success) return built

        ctx.setEnvironmentKey(variable, built.value)
        return this.success()
    },
})
