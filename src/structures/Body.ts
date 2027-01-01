import { Compiler, IExtendedCompiledFunctionField } from "@tryforge/forgescript"
import { parseValue, stringify } from "../functions/value"
import type { FieldDefault } from "../types"

/**
 * The compiled code of a method, field default or param default.
 */
export type Code = Pick<IExtendedCompiledFunctionField, "resolve" | "functions">

/**
 * The code of a method, field default or param default, compiled on first use.
 */
export class Body {
    private compiled?: Code

    /**
     * Creates a new body.
     * @param source The compiled code, the text to compile or a function that compiles it.
     * @param path The path of the class file for compile errors.
     */
    public constructor(
        private readonly source: Code | string | (() => Code),
        private readonly path?: string
    ) {}

    /**
     * Creates the body of a default from a class file. Every string in it is code. Other values are kept as is.
     * @param value The default to create the body from.
     * @param path The path of the class file for compile errors.
     */
    public static of(value: FieldDefault, path?: string) {
        return new Body(typeof value === "string" ? value : () => compileValue(value, path), path)
    }

    /**
     * Returns the compiled code. Throws if the text cannot be compiled.
     */
    public get code(): Code {
        if (typeof this.source === "object") return this.source

        return (this.compiled ??=
            typeof this.source === "string" ? Compiler.compile(this.source, this.path) : this.source())
    }
}

/**
 * Compiles every string in a value into a single code that outputs the value as JSON.
 * Each string is replaced by its own output.
 */
function compileValue(value: FieldDefault, path?: string): Code {
    const parts: Code[] = []
    const build = planOf(value, parts, path)

    return {
        functions: parts.flatMap((part) => part.functions),
        resolve: (args) => {
            let at = 0

            const outputs = parts.map((part) => {
                const own = args.slice(at, at + part.functions.length)
                at += part.functions.length

                return part.resolve(own)
            })

            return stringify(build(outputs))
        },
    }
}

/**
 * Compiles the strings of a value into `parts` and returns a function that rebuilds the value from their outputs.
 */
function planOf(value: FieldDefault, parts: Code[], path?: string): (outputs: string[]) => unknown {
    if (typeof value === "string") {
        const at = parts.push(Compiler.compile(value, path)) - 1
        return (outputs) => parseValue(outputs[at])
    }

    if (Array.isArray(value)) {
        const items = value.map((item) => planOf(item, parts, path))
        return (outputs) => items.map((item) => item(outputs))
    }

    if (value !== null && typeof value === "object") {
        const entries = Object.entries(value).map(([key, item]) => [key, planOf(item, parts, path)] as const)
        return (outputs) => Object.fromEntries(entries.map(([key, item]) => [key, item(outputs)]))
    }

    return () => value
}
