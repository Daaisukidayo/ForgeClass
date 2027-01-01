"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLASS_KEY = void 0;
exports.isInstance = isInstance;
exports.fieldsOf = fieldsOf;
/**
 * The key of an instance that holds its class name.
 */
exports.CLASS_KEY = "__class";
/**
 * Checks if a value is an instance, even if its class is not declared.
 * @param value The value to check.
 */
function isInstance(value) {
    return (typeof value === "object" &&
        value !== null &&
        !Array.isArray(value) &&
        typeof value[exports.CLASS_KEY] === "string");
}
/**
 * Returns a copy of the fields of an instance without its class name.
 * @param instance The instance to pull fields from.
 */
function fieldsOf(instance) {
    const fields = { ...instance };
    delete fields[exports.CLASS_KEY];
    return fields;
}
//# sourceMappingURL=Instance.js.map