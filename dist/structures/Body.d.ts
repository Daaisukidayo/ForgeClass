import { IExtendedCompiledFunctionField } from "@tryforge/forgescript";
import type { FieldDefault } from "../types";
/**
 * The compiled code of a method, field default or param default.
 */
export type Code = Pick<IExtendedCompiledFunctionField, "resolve" | "functions">;
/**
 * The code of a method, field default or param default, compiled on first use.
 */
export declare class Body {
    private readonly source;
    private readonly path?;
    private compiled?;
    /**
     * Creates a new body.
     * @param source The compiled code, the text to compile or a function that compiles it.
     * @param path The path of the class file for compile errors.
     */
    constructor(source: Code | string | (() => Code), path?: string | undefined);
    /**
     * Creates the body of a default from a class file. Every string in it is code. Other values are kept as is.
     * @param value The default to create the body from.
     * @param path The path of the class file for compile errors.
     */
    static of(value: FieldDefault, path?: string): Body;
    /**
     * Returns the compiled code. Throws if the text cannot be compiled.
     */
    get code(): Code;
}
//# sourceMappingURL=Body.d.ts.map