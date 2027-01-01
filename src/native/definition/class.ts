import { ArgType, ErrorType, IExtendedCompiledFunctionField, NativeFunction, Return } from "@tryforge/forgescript"
import { ClassDefinition } from "../../structures"
import { failureOf } from "../../functions/run"

export default new NativeFunction({
    name: "$class",
    version: "1.0.0",
    description: "Declares a class",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the class",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "body",
            description: "The class body, with its fields, methods and constructor",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    async execute(ctx) {
        const body = this.data.fields![1] as IExtendedCompiledFunctionField

        const { args, return: rt } = await this["resolveMultipleArgs"](ctx, 0)
        if (!this["isValidReturnType"](rt)) return rt
        const def = new ClassDefinition((args as [string])[0])
        if (!def.name) return this.error(ErrorType.MissingArg, this.data.name, "name")

        const outer = ctx.class
        if (outer) return this.customError(`Cannot declare class "${def.name}" inside class "${outer.name}"`)

        let ran: Return

        ctx.class = def
        try {
            ran = await this["resolveCode"](ctx, body)
        } finally {
            ctx.class = undefined
        }

        const failure = failureOf(this, ran, `the body of class "${def.name}"`, false)
        if (failure) return failure

        const defined = ctx.client.classes.define(def)
        if (!defined.ok) return this.customError(defined.reason)

        return this.success()
    },
})
