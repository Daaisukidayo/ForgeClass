import { ArgType, ErrorType, IExtendedCompiledFunctionField, NativeFunction } from "@tryforge/forgescript"
import { Body, CONSTRUCTOR } from "../../structures"
import { ParamTypes } from "../../functions/scope"

export default new NativeFunction({
    name: "$method",
    version: "1.0.0",
    description: "Declares a class method",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the method, after its modifiers",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "code",
            description: "The code to run when the method is called",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "params",
            description: "The params of the method, names or $param",
            rest: true,
            type: ArgType.String,
        },
    ],
    async execute(ctx) {
        const def = ctx.class
        if (!def) return this.customError("$method can only be used inside $class")

        const code = this.data.fields![1] as IExtendedCompiledFunctionField | undefined

        const types: ParamTypes = new Map()
        let resolved

        ctx.paramTypes = types
        try {
            resolved = await this["resolveMultipleArgs"](ctx, 0, 2)
        } finally {
            ctx.paramTypes = undefined
        }

        const { args, return: rt } = resolved
        if (!this["isValidReturnType"](rt)) return rt
        const [name, params] = args as [string, string[]]

        if (!name.trim()) return this.error(ErrorType.MissingArg, this.data.name, "name")
        if (!code) return this.error(ErrorType.MissingArg, this.data.name, "code")
        if (name === CONSTRUCTOR) return this.customError("The constructor can only be declared with $constructor")

        const typed = params.map((param) => ({ name: param, ...types.get(param.trim()) }))
        const added = def.addMethod(name, typed, new Body(code))
        if (!added.ok) return this.customError(added.reason)

        return this.success()
    },
})
