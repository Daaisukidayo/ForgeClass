import { ArgType, ErrorType, IExtendedCompiledFunctionField, NativeFunction } from "@tryforge/forgescript"
import { Body, ParamType } from "../../structures"
import type { IParamData } from "../../types"

export default new NativeFunction({
    name: "$param",
    version: "1.0.0",
    description: "Declares a typed param, in the params of $method or $constructor",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the param",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "type",
            description: "The type to convert the arg to, defaults to String",
            rest: false,
            type: ArgType.Enum,
            enum: ParamType,
        },
        {
            name: "required",
            description: "Whether it must be given, defaults to true unless there is a default value",
            rest: false,
            type: ArgType.Boolean,
        },
        {
            name: "rest",
            description: "Whether it takes all the remaining args, defaults to false",
            rest: false,
            type: ArgType.Boolean,
        },
        {
            name: "enum",
            description: "The variable holding the array or object of values an Enum takes",
            rest: false,
            type: ArgType.String,
        },
        {
            name: "default",
            description: "The value to use when it's left out or empty",
            rest: false,
            type: ArgType.String,
        },
    ],
    output: ArgType.String,
    async execute(ctx) {
        const params = ctx.paramTypes
        if (!params) return this.customError("$param can only be used in the params of $method or $constructor")

        const init = this.data.fields![5] as IExtendedCompiledFunctionField | undefined

        const { args, return: rt } = await this["resolveMultipleArgs"](ctx, 0, 1, 2, 3, 4)
        if (!this["isValidReturnType"](rt)) return rt
        const [name, type, required, rest, variable] = args

        const values = variable ? ctx.getEnvironmentKey(variable) : undefined
        if (variable && values === undefined) return this.error(ErrorType.UnknownXName, "variable", variable)

        params.set(name!.trim(), {
            type: type || type === ArgType.URL ? type : undefined,
            // ForgeScript passes "" for an empty arg, which would count as false
            required: typeof required === "boolean" ? required : undefined,
            rest: rest ?? undefined,
            enum: values as IParamData["enum"],
            default: init && new Body(init),
        })
        return this.success(name)
    },
})
