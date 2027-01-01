"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.valueAt = valueAt;
exports.setAt = setAt;
const checkName_1 = require("./checkName");
const result_1 = require("./result");
/**
 * Returns the value nested under the given keys or undefined if there is none.
 * @param value The value to read from.
 * @param keys The keys leading to the nested value.
 */
function valueAt(value, keys) {
    for (const key of keys) {
        if (typeof value !== "object" || value === null || !Object.hasOwn(value, key))
            return undefined;
        value = value[key];
    }
    return value;
}
/**
 * Sets a value nested inside the value of a field.
 * @param value The value of the field.
 * @param keys The keys leading to the nested value.
 * @param to The new nested value.
 * @param field The name of the field for error messages.
 * @returns An error if the keys do not lead into an object or array, or the last key is not valid there.
 */
function setAt(value, keys, to, field) {
    const path = keys.slice(0, -1);
    const key = keys[path.length];
    const holder = valueAt(value, path);
    const where = [field, ...path].join(".");
    if (typeof holder !== "object" || holder === null)
        return (0, result_1.fail)(`Field "${where}" is not an object or an array`);
    if (Array.isArray(holder)) {
        // The index after the last item adds a new one, while a later index would leave a hole
        const isIndex = /^(0|[1-9]\d*)$/.test(key) && Number(key) <= holder.length;
        if (!isIndex) {
            return (0, result_1.fail)(`Key "${key}" is not a valid index of field "${where}", which has a length of ${holder.length}`);
        }
    }
    else {
        const checked = (0, checkName_1.checkName)(key, "a key");
        if (!checked.ok)
            return (0, result_1.fail)(`Could not set a key of field "${where}": ${checked.reason}`);
    }
    ;
    holder[key] = to;
    return result_1.done;
}
//# sourceMappingURL=nested.js.map