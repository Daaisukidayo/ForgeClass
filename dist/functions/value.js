"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.looksLikeJSON = looksLikeJSON;
exports.parseJSON = parseJSON;
exports.parseValue = parseValue;
exports.parseScalar = parseScalar;
exports.stringify = stringify;
exports.toText = toText;
const result_1 = require("./result");
const JSON_START = /^\s*[[{]/;
const LONG_DIGITS = /\d{16,}/;
const INTEGER = /^-?\d+$/;
/**
 * Checks if a text starts like a JSON object or array.
 * @param text The text to check.
 */
function looksLikeJSON(text) {
    return JSON_START.test(text);
}
/**
 * Parses JSON, keeping integers that are too long to be exact as text.
 * @param text The JSON to parse.
 * @returns The parsed value or an error if the JSON is invalid.
 */
function parseJSON(text) {
    try {
        const value = JSON.parse(text);
        return (0, result_1.ok)(LONG_DIGITS.test(text) && hasUnsafeInteger(value) ? JSON.parse(text, keepLongIntegers) : value);
    }
    catch (err) {
        return (0, result_1.fail)(err instanceof Error ? err.message : String(err));
    }
}
/**
 * Checks if a value contains an integer too large to be exact, at any depth.
 */
function hasUnsafeInteger(value) {
    if (typeof value === "number")
        return Number.isInteger(value) && !Number.isSafeInteger(value);
    return typeof value === "object" && value !== null && Object.values(value).some(hasUnsafeInteger);
}
/**
 * Replaces inexact integers with their original text. Used as a `JSON.parse` reviver.
 */
function keepLongIntegers(_key, value, context) {
    if (typeof value === "number" && !Number.isSafeInteger(value) && context?.source && INTEGER.test(context.source)) {
        return context.source;
    }
    return value;
}
/**
 * Converts text to the value a field stores: null, parsed JSON or the result of `parseScalar`.
 * IDs and other numbers that would lose precision stay text.
 * @param text The text to convert.
 */
function parseValue(text) {
    if (text === "null")
        return null;
    if (looksLikeJSON(text)) {
        const parsed = parseJSON(text);
        if (parsed.ok)
            return parsed.value;
    }
    return parseScalar(text);
}
/**
 * Converts text to a boolean or a number. Other text is returned unchanged, including its quotes.
 * Numbers that would not convert back to the same text also stay text.
 * @param text The text to convert.
 */
function parseScalar(text) {
    if (text === "true")
        return true;
    if (text === "false")
        return false;
    const number = Number(text);
    if (Number.isFinite(number) && String(number) === text)
        return number;
    return text;
}
/**
 * Serializes a value as JSON, writing bigints as strings.
 * @param value The value to serialize.
 * @param indent The number of spaces to indent with.
 */
function stringify(value, indent) {
    return JSON.stringify(value, (_key, item) => (typeof item === "bigint" ? item.toString() : item), indent);
}
/**
 * Converts a value to the output of a function. Objects are serialized as JSON.
 * @param value The value to convert.
 */
function toText(value) {
    if (value === undefined)
        return undefined;
    if (typeof value === "string")
        return value;
    if (typeof value === "object")
        return stringify(value);
    return String(value);
}
//# sourceMappingURL=value.js.map