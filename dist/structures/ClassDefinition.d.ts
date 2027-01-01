import type { ArgType } from "@tryforge/forgescript";
import { Body } from "./Body";
import type { ParamType } from "./ParamType";
import { Access } from "../functions/declaration";
import { ParamInput } from "../functions/params";
import { Result } from "../functions/result";
import type { EnumValue } from "../types";
/**
 * The method name of the constructor.
 */
export declare const CONSTRUCTOR = "constructor";
/**
 * A declared param of a method.
 */
export interface IParam {
    name: string;
    type: ArgType | typeof ParamType.Instance;
    required: boolean;
    rest: boolean;
    /** The values of an `Enum` param by the text that selects them. */
    enum?: Map<string, EnumValue>;
    default?: Body;
}
/**
 * A declared field of a class.
 */
export interface IField {
    /** The code of the field default. */
    body: Body;
    access: Access;
    readonly: boolean;
}
/**
 * A declared method of a class.
 */
export interface IMethod {
    params: IParam[];
    body: Body;
    access: Access;
}
/**
 * Checks if a name belongs to a hidden member.
 * @param name The name to check.
 */
export declare const isHidden: (name: string) => boolean;
/**
 * A declared class. Contains only its own members, while `ClassManager` finds the inherited ones.
 */
export declare class ClassDefinition {
    /** The name of this class. */
    readonly name: string;
    /** The name of the parent class, or null if there is none. */
    parent: string | null;
    /** The instance fields in the order they were declared, including hidden ones. */
    readonly allFields: Map<string, IField>;
    /** The instance fields, excluding hidden ones. */
    readonly fields: Map<string, IField>;
    /** The instance methods and the constructor, excluding hidden ones. */
    readonly methods: Map<string, IMethod>;
    /** The hidden fields. */
    readonly hiddenFields: Map<string, IField>;
    /** The hidden methods. */
    readonly hiddenMethods: Map<string, IMethod>;
    /** The static fields, including hidden ones. */
    readonly staticFields: Map<string, IField>;
    /** The static methods, including hidden ones. */
    readonly staticMethods: Map<string, IMethod>;
    /** The values of the static fields, each set on first use. */
    readonly statics: Map<string, unknown>;
    /**
     * Creates a new class definition.
     * @param name The name of the class. Surrounding spaces and line breaks are removed.
     */
    constructor(name: string);
    /**
     * Describes a method or the constructor for error messages.
     * @param method The name of the method.
     */
    describeMethod(method: string): string;
    /**
     * Sets the parent class.
     * @param parent The name of the parent class.
     * @returns An error if the class already has a parent, or the name is empty or its own.
     */
    extend(parent: string): Result<void>;
    /**
     * Declares a field.
     * @param declaration The name of the field with its modifiers before it.
     * @param body The code of the field default.
     * @returns An error if the declaration is invalid or the field is already declared.
     */
    addField(declaration: string, body: Body): Result<void>;
    /**
     * Declares a method or the constructor.
     * @param declaration The name of the method with its modifiers before it.
     * @param params The params of the method, in order.
     * @param body The code of the method.
     * @returns An error if the declaration or a param is invalid, or the method is already declared.
     */
    addMethod(declaration: string, params: ParamInput[], body: Body): Result<void>;
}
//# sourceMappingURL=ClassDefinition.d.ts.map