"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ACCESS = void 0;
exports.parseDeclaration = parseDeclaration;
const result_1 = require("./result");
/**
 * The access modifiers, from the least to the most restrictive.
 */
exports.ACCESS = ["public", "protected", "private"];
const WORDS = new Set([...exports.ACCESS, "static", "readonly"]);
/**
 * Parses a member declaration such as `private readonly hp`.
 * @param text The modifiers followed by the name.
 * @param kind The kind of member being declared.
 * @returns The name with its modifiers or an error for an invalid name or an unknown, repeated or conflicting modifier.
 */
function parseDeclaration(text, kind) {
    const words = text.trim().split(/\s+/);
    const name = words.pop() ?? "";
    if (!name)
        return (0, result_1.fail)(`The ${kind} is missing its name`);
    const used = new Set();
    for (const word of words) {
        if (!WORDS.has(word))
            return (0, result_1.fail)(`Unknown modifier "${word}", must be one of: ${[...WORDS].join(", ")}`);
        if (used.has(word))
            return (0, result_1.fail)(`Modifier "${word}" is used twice`);
        used.add(word);
    }
    const access = [...used].filter((word) => exports.ACCESS.includes(word));
    const label = `${kind === "field" ? "Field" : "Method"} "${name}"`;
    if (name === "#")
        return (0, result_1.fail)(`The ${kind} is missing its name after the #`);
    if (name === "#constructor")
        return (0, result_1.fail)(`Cannot use "#constructor" as a name`);
    if (access.length > 1)
        return (0, result_1.fail)(`${label} cannot be both ${access[0]} and ${access[1]}`);
    if (name.startsWith("#") && access.length)
        return (0, result_1.fail)(`${label} is private because of its # and cannot have access modifiers`);
    if (kind === "method" && used.has("readonly"))
        return (0, result_1.fail)(`Method "${name}" cannot be readonly`);
    if (name === "constructor" && used.size)
        return (0, result_1.fail)("The constructor cannot have modifiers");
    return (0, result_1.ok)({
        name,
        access: access[0] ?? (name.startsWith("#") ? "private" : "public"),
        static: used.has("static"),
        readonly: used.has("readonly"),
    });
}
//# sourceMappingURL=declaration.js.map