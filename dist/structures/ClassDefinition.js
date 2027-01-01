"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClassDefinition = exports.isHidden = exports.CONSTRUCTOR = void 0;
const Instance_1 = require("./Instance");
const declaration_1 = require("../functions/declaration");
const checkName_1 = require("../functions/checkName");
const params_1 = require("../functions/params");
const result_1 = require("../functions/result");
/**
 * The method name of the constructor.
 */
exports.CONSTRUCTOR = "constructor";
/**
 * Checks if a name belongs to a hidden member.
 * @param name The name to check.
 */
const isHidden = (name) => name.startsWith("#");
exports.isHidden = isHidden;
/**
 * A declared class. Contains only its own members, while `ClassManager` finds the inherited ones.
 */
class ClassDefinition {
    /** The name of this class. */
    name;
    /** The name of the parent class, or null if there is none. */
    parent = null;
    /** The instance fields in the order they were declared, including hidden ones. */
    allFields = new Map();
    /** The instance fields, excluding hidden ones. */
    fields = new Map();
    /** The instance methods and the constructor, excluding hidden ones. */
    methods = new Map();
    /** The hidden fields. */
    hiddenFields = new Map();
    /** The hidden methods. */
    hiddenMethods = new Map();
    /** The static fields, including hidden ones. */
    staticFields = new Map();
    /** The static methods, including hidden ones. */
    staticMethods = new Map();
    /** The values of the static fields, each set on first use. */
    statics = new Map();
    /**
     * Creates a new class definition.
     * @param name The name of the class. Surrounding spaces and line breaks are removed.
     */
    constructor(name) {
        this.name = name.trim();
    }
    /**
     * Describes a method or the constructor for error messages.
     * @param method The name of the method.
     */
    describeMethod(method) {
        return method === exports.CONSTRUCTOR ? `the constructor of class "${this.name}"` : `method "${this.name}.${method}"`;
    }
    /**
     * Sets the parent class.
     * @param parent The name of the parent class.
     * @returns An error if the class already has a parent, or the name is empty or its own.
     */
    extend(parent) {
        const name = typeof parent === "string" ? parent.trim() : "";
        if (this.parent !== null)
            return (0, result_1.fail)(`Class "${this.name}" already extends class "${this.parent}"`);
        if (!name)
            return (0, result_1.fail)(`Class "${this.name}" is missing the name of its parent`);
        if (name === this.name)
            return (0, result_1.fail)(`Class "${this.name}" cannot extend itself`);
        this.parent = name;
        return result_1.done;
    }
    /**
     * Declares a field.
     * @param declaration The name of the field with its modifiers before it.
     * @param body The code of the field default.
     * @returns An error if the declaration is invalid or the field is already declared.
     */
    addField(declaration, body) {
        const parsed = (0, declaration_1.parseDeclaration)(declaration, "field");
        if (!parsed.ok) {
            return (0, result_1.fail)(`Could not declare field "${declaration.trim()}" of class "${this.name}": ${parsed.reason}`);
        }
        const { name, access, readonly } = parsed.value;
        if (!(0, exports.isHidden)(name)) {
            if (name === Instance_1.CLASS_KEY)
                return (0, result_1.fail)(`Cannot use "${Instance_1.CLASS_KEY}" as a field name because it holds the class name`);
            const checked = (0, checkName_1.checkName)(name, "a field name");
            if (!checked.ok)
                return checked;
        }
        const fields = parsed.value.static ? this.staticFields : (0, exports.isHidden)(name) ? this.hiddenFields : this.fields;
        if (fields.has(name))
            return (0, result_1.fail)(`Cannot declare field "${this.name}.${name}" twice`);
        const field = { body, access, readonly };
        fields.set(name, field);
        if (!parsed.value.static)
            this.allFields.set(name, field);
        return result_1.done;
    }
    /**
     * Declares a method or the constructor.
     * @param declaration The name of the method with its modifiers before it.
     * @param params The params of the method, in order.
     * @param body The code of the method.
     * @returns An error if the declaration or a param is invalid, or the method is already declared.
     */
    addMethod(declaration, params, body) {
        const parsed = (0, declaration_1.parseDeclaration)(declaration, "method");
        if (!parsed.ok) {
            return (0, result_1.fail)(`Could not declare method "${declaration.trim()}" of class "${this.name}": ${parsed.reason}`);
        }
        const { name, access } = parsed.value;
        const label = this.describeMethod(name);
        const methods = parsed.value.static ? this.staticMethods : (0, exports.isHidden)(name) ? this.hiddenMethods : this.methods;
        if (methods.has(name))
            return (0, result_1.fail)(`Cannot declare ${label} twice`);
        const read = (0, params_1.toParams)(params);
        if (!read.ok)
            return (0, result_1.fail)(`Could not declare ${label}: ${read.reason}`);
        const names = read.value.map((param) => param.name);
        for (const [i, param] of names.entries()) {
            const checked = (0, checkName_1.checkName)(param, "a param name");
            if (!checked.ok)
                return (0, result_1.fail)(`Could not declare ${label}: ${checked.reason}`);
            if (param === "this")
                return (0, result_1.fail)(`Could not declare ${label}: Cannot use "this" as a param name because it holds the instance`);
            if (names.indexOf(param) !== i)
                return (0, result_1.fail)(`Could not declare ${label}: Param "${param}" is declared twice`);
        }
        methods.set(name, { params: read.value, body, access });
        return result_1.done;
    }
}
exports.ClassDefinition = ClassDefinition;
//# sourceMappingURL=ClassDefinition.js.map