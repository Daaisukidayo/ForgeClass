import { ArgType, CompiledFunction, Context, ErrorType, IArg, Return, ReturnType } from "@tryforge/forgescript"
import { Body, IParam, ParamType } from "../structures"
import type { EnumValue, IParamData } from "../types"
import { instanceIn } from "./lookup"
import { fail, ok, Result } from "./result"

/**
 * The input used to declare a param: its name or its data with a compiled default.
 */
export type ParamInput = string | (Omit<IParamData, "default"> & { default?: Body })

/**
 * Validates the params of a method and fills in the omitted options.
 * @param inputs The params to declare, in order.
 * @returns The declared params or an error for the first invalid one.
 */
export function toParams(inputs: ParamInput[]): Result<IParam[]> {
    const params: IParam[] = []

    for (const [i, input] of inputs.entries()) {
        const data = typeof input === "string" ? { name: input } : input
        if (typeof data?.name !== "string") return fail("A param is missing its name")

        const name = data.name.trim()

        const type = typeOf(data.type)
        if (type === null) return fail(`Unknown type "${data.type}" for param "${name}"`)

        const { default: init, required = !init, rest = false } = data

        if (type === ArgType.Enum && data.enum === undefined)
            return fail(`Param "${name}" is of type Enum but has no enum`)
        if (type !== ArgType.Enum && data.enum !== undefined) {
            return fail(`Param "${name}" has an enum, so its type must be Enum`)
        }

        const values = data.enum === undefined ? undefined : valuesOf(data.enum)
        if (values === null) {
            return fail(`The enum of param "${name}" must be an array or object of strings, numbers and booleans`)
        }

        if (init && required) return fail(`Param "${name}" has a default and cannot be required`)
        if (init && rest) return fail(`Rest param "${name}" cannot have a default`)
        if (rest && i !== inputs.length - 1)
            return fail(`Param "${name}" cannot be rest because it is not the last one`)
        if (required && params.some((before) => !before.required)) {
            return fail(`Required param "${name}" cannot follow an optional one`)
        }

        params.push({ name, type, required, rest, enum: values, default: init })
    }

    return ok(params)
}

/**
 * Maps the accepted texts of an enum to its values. Returns null if the enum is empty or invalid.
 */
function valuesOf(source: unknown): Map<string, EnumValue> | null {
    if (typeof source !== "object" || source === null) return null

    const entries: Array<[string, unknown]> = Array.isArray(source)
        ? Array.from(source, (value) => [String(value), value])
        : Object.entries(source)

    const valid = entries.length && entries.every(([, value]) => ["string", "number", "boolean"].includes(typeof value))
    return valid ? new Map(entries as Array<[string, EnumValue]>) : null
}

/**
 * Resolves a param type from its number or name. Returns null if there is no such type.
 */
function typeOf(type: IParamData["type"]): IParam["type"] | null {
    if (type === undefined) return ArgType.String
    if (type === ParamType.Instance) return type
    if (typeof type === "number") return ArgType[type] === undefined ? null : type

    const value = Object.hasOwn(ArgType, type) ? (ArgType as unknown as Record<string, unknown>)[type] : undefined
    return typeof value === "number" ? value : null
}

/**
 * Returns the minimum and maximum number of args a method takes.
 * @param params The params of the method.
 */
export function arityOf(params: IParam[]) {
    return {
        min: params.filter((param) => param.required).length,
        max: params.at(-1)?.rest ? Infinity : params.length,
    }
}

/**
 * Converts the args given for a param. A rest param gets an array of all of them.
 * @param fn The function that runs the method.
 * @param ctx The context of the caller.
 * @param param The param to convert the args for.
 * @param args The remaining args, starting with the one for this param.
 * @param where The method for error messages.
 */
export async function argOf(fn: CompiledFunction, ctx: Context, param: IParam, args: string[], where: string) {
    if (!param.rest) {
        return args.length ? convert(fn, ctx, param, args[0], where) : new Return(ReturnType.Success, undefined)
    }

    const rest: unknown[] = []

    for (const text of args) {
        const rt = await convert(fn, ctx, param, text, where)
        if (!rt.success) return rt

        rest.push(rt.value)
    }

    return new Return(ReturnType.Success, rest)
}

/**
 * Converts text to the type of a param, the way ForgeScript converts the args of its own functions.
 * `String` and an empty optional arg are returned unchanged, while `Instance` is read from the variable with that name.
 * Dates and bigints are returned as text.
 * @param fn The function that runs the method.
 * @param ctx The context to resolve the value in.
 * @param param The param to convert the text for.
 * @param text The text to convert.
 * @param where The method for error messages.
 */
export async function convert(
    fn: CompiledFunction,
    ctx: Context,
    param: IParam,
    text: string,
    where: string
): Promise<Return> {
    const { name, type, required } = param
    // ForgeScript 2.9.0 converts an empty optional arg to null, which $env prints
    if (type === ArgType.String || (!text && !required)) return new Return(ReturnType.Success, text)

    // The error ForgeScript returns for an Enum does not list the values
    if (param.enum) {
        if (param.enum.has(text)) return new Return(ReturnType.Success, param.enum.get(text))

        const values = [...param.enum.keys()].join(", ")
        return fn.customError(`Given value "${text}" for argument "${name}" of ${where} must be one of: ${values}`)
    }

    if (type === ParamType.Instance) {
        const found = instanceIn(ctx, text)
        return found.ok ? new Return(ReturnType.Success, found.value.instance) : fn.customError(found.reason)
    }

    const arg: IArg = { name, description: "", type, required, rest: false }

    try {
        const rt = await fn["resolveArg"](ctx, arg, {}, text, [])

        // $env prints these in quotes, which a field would store
        if (rt.value instanceof Date) return new Return(ReturnType.Success, rt.value.toISOString())
        if (typeof rt.value === "bigint") return new Return(ReturnType.Success, rt.value.toString())

        return rt
    } catch {
        // ForgeScript throws on an invalid BigInt, and up to 2.8.0 on an unknown channel, instead of returning an error.
        // It accepts an invalid Date, on which toISOString throws
        return fn.error(ErrorType.InvalidArgType, text, name, ArgType[type])
    }
}
