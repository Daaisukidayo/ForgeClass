import { ArgType, IExtendedCompiledFunctionField, NativeFunction } from "@tryforge/forgescript"
import { Body, CONSTRUCTOR } from "../../structures"
import { ParamTypes } from "../../functions/scope"

export default new NativeFunction({
    name: "$constructor",
    version: "1.0.0",
    description: "Declares the class constructor",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "code",
            description: "The code to run when an instance is created",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "params",
            description: "The params of the constructor, names or $param",
            rest: true,
            type: ArgType.String,
        },
    ],
    async execute(ctx) {
        const def = ctx.class
        if (!def) return this.customError("$constructor can only be used inside $class")

        const code = this.data.fields![0] as IExtendedCompiledFunctionField

        const types: ParamTypes = new Map()
        let resolved

        ctx.paramTypes = types
        try {
            resolved = await this["resolveMultipleArgs"](ctx, 1)
        } finally {
            ctx.paramTypes = undefined
        }

        const { args, return: rt } = resolved
        if (!this["isValidReturnType"](rt)) return rt
        const [params] = args as [string[]]

        const typed = params.map((param) => ({ name: param, ...types.get(param.trim()) }))
        const added = def.addMethod(CONSTRUCTOR, typed, new Body(code))
        if (!added.ok) return this.customError(added.reason)

        return this.success()
    },
})
