import type { ArgType } from "@tryforge/forgescript"
import { Body } from "./Body"
import { CLASS_KEY } from "./Instance"
import type { ParamType } from "./ParamType"
import { Access, parseDeclaration } from "../functions/declaration"
import { checkName } from "../functions/checkName"
import { ParamInput, toParams } from "../functions/params"
import { done, fail, Result } from "../functions/result"
import type { EnumValue } from "../types"

/**
 * The method name of the constructor.
 */
export const CONSTRUCTOR = "constructor"

/**
 * A declared param of a method.
 */
export interface IParam {
    name: string
    type: ArgType | typeof ParamType.Instance
    required: boolean
    rest: boolean
    /** The values of an `Enum` param by the text that selects them. */
    enum?: Map<string, EnumValue>
    default?: Body
}

/**
 * A declared field of a class.
 */
export interface IField {
    /** The code of the field default. */
    body: Body
    access: Access
    readonly: boolean
}

/**
 * A declared method of a class.
 */
export interface IMethod {
    params: IParam[]
    body: Body
    access: Access
}

/**
 * Checks if a name belongs to a hidden member.
 * @param name The name to check.
 */
export const isHidden = (name: string) => name.startsWith("#")

/**
 * A declared class. Contains only its own members, while `ClassManager` finds the inherited ones.
 */
export class ClassDefinition {
    /** The name of this class. */
    public readonly name: string

    /** The name of the parent class, or null if there is none. */
    public parent: string | null = null

    /** The instance fields in the order they were declared, including hidden ones. */
    public readonly allFields = new Map<string, IField>()

    /** The instance fields, excluding hidden ones. */
    public readonly fields = new Map<string, IField>()

    /** The instance methods and the constructor, excluding hidden ones. */
    public readonly methods = new Map<string, IMethod>()

    /** The hidden fields. */
    public readonly hiddenFields = new Map<string, IField>()

    /** The hidden methods. */
    public readonly hiddenMethods = new Map<string, IMethod>()

    /** The static fields, including hidden ones. */
    public readonly staticFields = new Map<string, IField>()

    /** The static methods, including hidden ones. */
    public readonly staticMethods = new Map<string, IMethod>()

    /** The values of the static fields, each set on first use. */
    public readonly statics = new Map<string, unknown>()

    /**
     * Creates a new class definition.
     * @param name The name of the class. Surrounding spaces and line breaks are removed.
     */
    public constructor(name: string) {
        this.name = name.trim()
    }

    /**
     * Describes a method or the constructor for error messages.
     * @param method The name of the method.
     */
    public describeMethod(method: string) {
        return method === CONSTRUCTOR ? `the constructor of class "${this.name}"` : `method "${this.name}.${method}"`
    }

    /**
     * Sets the parent class.
     * @param parent The name of the parent class.
     * @returns An error if the class already has a parent, or the name is empty or its own.
     */
    public extend(parent: string): Result<void> {
        const name = typeof parent === "string" ? parent.trim() : ""

        if (this.parent !== null) return fail(`Class "${this.name}" already extends class "${this.parent}"`)
        if (!name) return fail(`Class "${this.name}" is missing the name of its parent`)
        if (name === this.name) return fail(`Class "${this.name}" cannot extend itself`)

        this.parent = name
        return done
    }

    /**
     * Declares a field.
     * @param declaration The name of the field with its modifiers before it.
     * @param body The code of the field default.
     * @returns An error if the declaration is invalid or the field is already declared.
     */
    public addField(declaration: string, body: Body): Result<void> {
        const parsed = parseDeclaration(declaration, "field")
        if (!parsed.ok) {
            return fail(`Could not declare field "${declaration.trim()}" of class "${this.name}": ${parsed.reason}`)
        }

        const { name, access, readonly } = parsed.value

        if (!isHidden(name)) {
            if (name === CLASS_KEY)
                return fail(`Cannot use "${CLASS_KEY}" as a field name because it holds the class name`)

            const checked = checkName(name, "a field name")
            if (!checked.ok) return checked
        }

        const fields = parsed.value.static ? this.staticFields : isHidden(name) ? this.hiddenFields : this.fields
        if (fields.has(name)) return fail(`Cannot declare field "${this.name}.${name}" twice`)

        const field = { body, access, readonly }

        fields.set(name, field)
        if (!parsed.value.static) this.allFields.set(name, field)

        return done
    }

    /**
     * Declares a method or the constructor.
     * @param declaration The name of the method with its modifiers before it.
     * @param params The params of the method, in order.
     * @param body The code of the method.
     * @returns An error if the declaration or a param is invalid, or the method is already declared.
     */
    public addMethod(declaration: string, params: ParamInput[], body: Body): Result<void> {
        const parsed = parseDeclaration(declaration, "method")
        if (!parsed.ok) {
            return fail(`Could not declare method "${declaration.trim()}" of class "${this.name}": ${parsed.reason}`)
        }

        const { name, access } = parsed.value

        const label = this.describeMethod(name)
        const methods = parsed.value.static ? this.staticMethods : isHidden(name) ? this.hiddenMethods : this.methods
        if (methods.has(name)) return fail(`Cannot declare ${label} twice`)

        const read = toParams(params)
        if (!read.ok) return fail(`Could not declare ${label}: ${read.reason}`)

        const names = read.value.map((param) => param.name)

        for (const [i, param] of names.entries()) {
            const checked = checkName(param, "a param name")
            if (!checked.ok) return fail(`Could not declare ${label}: ${checked.reason}`)

            if (param === "this")
                return fail(
                    `Could not declare ${label}: Cannot use "this" as a param name because it holds the instance`
                )
            if (names.indexOf(param) !== i)
                return fail(`Could not declare ${label}: Param "${param}" is declared twice`)
        }

        methods.set(name, { params: read.value, body, access })
        return done
    }
}
