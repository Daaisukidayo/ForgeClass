import type { ArgType } from "@tryforge/forgescript"
import type { ParamType } from "./structures"

/**
 * The data of a typed param, as in ForgeScript's own functions. A param given as a plain name receives text.
 */
export interface IParamData {
    /** The name of the param, read in the code with `$env[name]`. */
    name: string
    /** The type of the param or its name. `Instance` takes the object in a variable. Defaults to `String`. */
    type?: ArgType | keyof typeof ParamType
    /** Whether the param is required. Cannot follow an optional one. Defaults to `true` without a `default`. */
    required?: boolean
    /** Whether the param takes the remaining args as an array. Only the last param can be rest. */
    rest?: boolean
    /** The values an `Enum` param accepts, as a list or an object with the value the method gets for each name. */
    enum?: readonly EnumValue[] | Record<string, EnumValue>
    /** The value used when the arg is omitted or empty. Its strings are code run on each call. */
    default?: FieldDefault
}

/**
 * The value of an `Enum` param.
 */
export type EnumValue = string | number | boolean

/**
 * The default of a field or param in a class file. Every string in it is code, even a nested one.
 * Other values are kept as is.
 */
export type FieldDefault = string | number | boolean | null | FieldDefault[] | { [key: string]: FieldDefault }

/**
 * The data of a method with params in a class file.
 */
export interface IMethodData {
    /** The names or typed params of the method, in order. */
    params?: Array<string | IParamData>

    /** The code of the method. */
    code: string
}

/**
 * The data of a class, as exported by a class file.
 */
export interface IClassData {
    /** The name of the class. Adding a class with the same name replaces it. */
    name: string

    /** The name of the parent class. */
    extends?: string

    /** The defaults of the fields by name. Modifiers go before the name, as in `"private hp": 100`. */
    fields?: Record<string, FieldDefault>

    /** The methods by name, as code or with params. Modifiers go before the name. */
    methods?: Record<string, string | IMethodData> & {
        // Without it TypeScript types the key as Object.prototype.constructor, the Function every object inherits
        /** The constructor of the class, run by `$new`. */
        constructor?: string | IMethodData | Function
    }
}
