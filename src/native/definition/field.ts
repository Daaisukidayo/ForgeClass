import { ArgType, ErrorType, IExtendedCompiledFunctionField, NativeFunction } from "@tryforge/forgescript"
import { Body } from "../../structures"

export default new NativeFunction({
    name: "$field",
    version: "1.0.0",
    description: "Declares a class field",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the field, after its modifiers",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "default",
            description: "The code that gives the default value",
            rest: false,
            type: ArgType.String,
        },
    ],
    async execute(ctx) {
        const def = ctx.class
        if (!def) return this.customError("$field can only be used inside $class")

        const init = this.data.fields![1] as IExtendedCompiledFunctionField | undefined

        const { args, return: rt } = await this["resolveMultipleArgs"](ctx, 0)
        if (!this["isValidReturnType"](rt)) return rt
        const [name] = args as [string]
        if (!name.trim()) return this.error(ErrorType.MissingArg, this.data.name, "name")

        const added = def.addField(name, new Body(init ?? ""))
        if (!added.ok) return this.customError(added.reason)

        return this.success()
    },
})
