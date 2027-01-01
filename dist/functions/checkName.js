"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FORBIDDEN_KEYS = void 0;
exports.checkName = checkName;
const result_1 = require("./result");
/**
 * The names that lead to the prototype of an object.
 */
exports.FORBIDDEN_KEYS = new Set(["__proto__", "prototype", "constructor"]);
/**
 * Checks that a name is not empty and does not lead to the prototype.
 * @param name The name to check.
 * @param what The kind of name for the error message, such as "a field name".
 */
function checkName(name, what) {
    if (!name)
        return (0, result_1.fail)(`${what[0].toUpperCase()}${what.slice(1)} cannot be empty`);
    if (exports.FORBIDDEN_KEYS.has(name))
        return (0, result_1.fail)(`Cannot use "${name}" as ${what} because it leads to the prototype`);
    return (0, result_1.ok)(name);
}
//# sourceMappingURL=checkName.js.map