"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.done = exports.fail = exports.ok = void 0;
/**
 * Creates a successful result.
 * @param value The value of the result.
 */
const ok = (value) => ({ ok: true, value });
exports.ok = ok;
/**
 * Creates a failed result.
 * @param reason The error message explaining the failure.
 */
const fail = (reason) => ({ ok: false, reason });
exports.fail = fail;
/**
 * The successful result of an operation without a value.
 */
exports.done = (0, exports.ok)(undefined);
//# sourceMappingURL=result.js.map