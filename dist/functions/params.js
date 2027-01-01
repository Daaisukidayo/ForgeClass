"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toParams = toParams;
exports.arityOf = arityOf;
exports.argOf = argOf;
exports.convert = convert;
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../structures");
const lookup_1 = require("./lookup");
const result_1 = require("./result");
/**
 * Validates the params of a method and fills in the omitted options.
 * @param inputs The params to declare, in order.
 * @returns The declared params or an error for the first invalid one.
 */
function toParams(inputs) {
    const params = [];
    for (const [i, input] of inputs.entries()) {
        const data = typeof input === "string" ? { name: input } : input;
        if (typeof data?.name !== "string")
            return (0, result_1.fail)("A param is missing its name");
        const name = data.name.trim();
        const type = typeOf(data.type);
        if (type === null)
            return (0, result_1.fail)(`Unknown type "${data.type}" for param "${name}"`);
        const { default: init, required = !init, rest = false } = data;
        if (type === forgescript_1.ArgType.Enum && data.enum === undefined)
            return (0, result_1.fail)(`Param "${name}" is of type Enum but has no enum`);
        if (type !== forgescript_1.ArgType.Enum && data.enum !== undefined) {
            return (0, result_1.fail)(`Param "${name}" has an enum, so its type must be Enum`);
        }
        const values = data.enum === undefined ? undefined : valuesOf(data.enum);
        if (values === null) {
            return (0, result_1.fail)(`The enum of param "${name}" must be an array or object of strings, numbers and booleans`);
        }
        if (init && required)
            return (0, result_1.fail)(`Param "${name}" has a default and cannot be required`);
        if (init && rest)
            return (0, result_1.fail)(`Rest param "${name}" cannot have a default`);
        if (rest && i !== inputs.length - 1)
            return (0, result_1.fail)(`Param "${name}" cannot be rest because it is not the last one`);
        if (required && params.some((before) => !before.required)) {
            return (0, result_1.fail)(`Required param "${name}" cannot follow an optional one`);
        }
        params.push({ name, type, required, rest, enum: values, default: init });
    }
    return (0, result_1.ok)(params);
}
/**
 * Maps the accepted texts of an enum to its values. Returns null if the enum is empty or invalid.
 */
function valuesOf(source) {
    if (typeof source !== "object" || source === null)
        return null;
    const entries = Array.isArray(source)
        ? Array.from(source, (value) => [String(value), value])
        : Object.entries(source);
    const valid = entries.length && entries.every(([, value]) => ["string", "number", "boolean"].includes(typeof value));
    return valid ? new Map(entries) : null;
}
/**
 * Resolves a param type from its number or name. Returns null if there is no such type.
 */
function typeOf(type) {
    if (type === undefined)
        return forgescript_1.ArgType.String;
    if (type === structures_1.ParamType.Instance)
        return type;
    if (typeof type === "number")
        return forgescript_1.ArgType[type] === undefined ? null : type;
    const value = Object.hasOwn(forgescript_1.ArgType, type) ? forgescript_1.ArgType[type] : undefined;
    return typeof value === "number" ? value : null;
}
/**
 * Returns the minimum and maximum number of args a method takes.
 * @param params The params of the method.
 */
function arityOf(params) {
    return {
        min: params.filter((param) => param.required).length,
        max: params.at(-1)?.rest ? Infinity : params.length,
    };
}
/**
 * Converts the args given for a param. A rest param gets an array of all of them.
 * @param fn The function that runs the method.
 * @param ctx The context of the caller.
 * @param param The param to convert the args for.
 * @param args The remaining args, starting with the one for this param.
 * @param where The method for error messages.
 */
async function argOf(fn, ctx, param, args, where) {
    if (!param.rest) {
        return args.length ? convert(fn, ctx, param, args[0], where) : new forgescript_1.Return(forgescript_1.ReturnType.Success, undefined);
    }
    const rest = [];
    for (const text of args) {
        const rt = await convert(fn, ctx, param, text, where);
        if (!rt.success)
            return rt;
        rest.push(rt.value);
    }
    return new forgescript_1.Return(forgescript_1.ReturnType.Success, rest);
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
async function convert(fn, ctx, param, text, where) {
    const { name, type, required } = param;
    // ForgeScript 2.9.0 converts an empty optional arg to null, which $env prints
    if (type === forgescript_1.ArgType.String || (!text && !required))
        return new forgescript_1.Return(forgescript_1.ReturnType.Success, text);
    // The error ForgeScript returns for an Enum does not list the values
    if (param.enum) {
        if (param.enum.has(text))
            return new forgescript_1.Return(forgescript_1.ReturnType.Success, param.enum.get(text));
        const values = [...param.enum.keys()].join(", ");
        return fn.customError(`Given value "${text}" for argument "${name}" of ${where} must be one of: ${values}`);
    }
    if (type === structures_1.ParamType.Instance) {
        const found = (0, lookup_1.instanceIn)(ctx, text);
        return found.ok ? new forgescript_1.Return(forgescript_1.ReturnType.Success, found.value.instance) : fn.customError(found.reason);
    }
    const arg = { name, description: "", type, required, rest: false };
    try {
        const rt = await fn["resolveArg"](ctx, arg, {}, text, []);
        // $env prints these in quotes, which a field would store
        if (rt.value instanceof Date)
            return new forgescript_1.Return(forgescript_1.ReturnType.Success, rt.value.toISOString());
        if (typeof rt.value === "bigint")
            return new forgescript_1.Return(forgescript_1.ReturnType.Success, rt.value.toString());
        return rt;
    }
    catch {
        // ForgeScript throws on an invalid BigInt, and up to 2.8.0 on an unknown channel, instead of returning an error.
        // It accepts an invalid Date, on which toISOString throws
        return fn.error(forgescript_1.ErrorType.InvalidArgType, text, name, forgescript_1.ArgType[type]);
    }
}
//# sourceMappingURL=params.js.map