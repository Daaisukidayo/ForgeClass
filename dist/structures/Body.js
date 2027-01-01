"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Body = void 0;
const forgescript_1 = require("@tryforge/forgescript");
const value_1 = require("../functions/value");
/**
 * The code of a method, field default or param default, compiled on first use.
 */
class Body {
    source;
    path;
    compiled;
    /**
     * Creates a new body.
     * @param source The compiled code, the text to compile or a function that compiles it.
     * @param path The path of the class file for compile errors.
     */
    constructor(source, path) {
        this.source = source;
        this.path = path;
    }
    /**
     * Creates the body of a default from a class file. Every string in it is code. Other values are kept as is.
     * @param value The default to create the body from.
     * @param path The path of the class file for compile errors.
     */
    static of(value, path) {
        return new Body(typeof value === "string" ? value : () => compileValue(value, path), path);
    }
    /**
     * Returns the compiled code. Throws if the text cannot be compiled.
     */
    get code() {
        if (typeof this.source === "object")
            return this.source;
        return (this.compiled ??=
            typeof this.source === "string" ? forgescript_1.Compiler.compile(this.source, this.path) : this.source());
    }
}
exports.Body = Body;
/**
 * Compiles every string in a value into a single code that outputs the value as JSON.
 * Each string is replaced by its own output.
 */
function compileValue(value, path) {
    const parts = [];
    const build = planOf(value, parts, path);
    return {
        functions: parts.flatMap((part) => part.functions),
        resolve: (args) => {
            let at = 0;
            const outputs = parts.map((part) => {
                const own = args.slice(at, at + part.functions.length);
                at += part.functions.length;
                return part.resolve(own);
            });
            return (0, value_1.stringify)(build(outputs));
        },
    };
}
/**
 * Compiles the strings of a value into `parts` and returns a function that rebuilds the value from their outputs.
 */
function planOf(value, parts, path) {
    if (typeof value === "string") {
        const at = parts.push(forgescript_1.Compiler.compile(value, path)) - 1;
        return (outputs) => (0, value_1.parseValue)(outputs[at]);
    }
    if (Array.isArray(value)) {
        const items = value.map((item) => planOf(item, parts, path));
        return (outputs) => items.map((item) => item(outputs));
    }
    if (value !== null && typeof value === "object") {
        const entries = Object.entries(value).map(([key, item]) => [key, planOf(item, parts, path)]);
        return (outputs) => Object.fromEntries(entries.map(([key, item]) => [key, item(outputs)]));
    }
    return () => value;
}
//# sourceMappingURL=Body.js.map