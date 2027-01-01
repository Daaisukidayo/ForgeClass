"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.slotOf = void 0;
exports.hiddenField = hiddenField;
exports.hiddenMethod = hiddenMethod;
exports.hasHiddenField = hasHiddenField;
exports.hasHiddenMethod = hasHiddenMethod;
const scope_1 = require("./scope");
const result_1 = require("./result");
// A # member is looked up in the class whose code is running, not in the class of the instance
/**
 * Returns the key of a hidden field in `ClassManager.hiddenOf`.
 * No other field gets the same key because field names cannot contain spaces.
 * @param owner The class that declares the field.
 * @param name The name of the field.
 */
const slotOf = (owner, name) => `${owner.name} ${name}`;
exports.slotOf = slotOf;
/**
 * Returns the class whose code is running or an error outside of class code.
 */
function runningClass(ctx, name) {
    const frame = (0, scope_1.frameOf)(ctx);
    return frame ? (0, result_1.ok)(frame.owner) : (0, result_1.fail)(`Member "${name}" can only be used inside the methods of its class`);
}
/**
 * Finds a hidden field of the class whose code is running.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the field, including the `#`.
 * @returns The field or an error if it does not exist or the instance is of an unrelated class.
 */
function hiddenField(ctx, def, name) {
    const running = runningClass(ctx, name);
    if (!running.ok)
        return running;
    const owner = running.value;
    const field = owner.hiddenFields.get(name);
    if (!field)
        return (0, result_1.fail)(`Class "${owner.name}" has no field "${name}"`);
    const branded = brand(ctx, owner, def, name);
    return branded.ok ? (0, result_1.ok)({ ...field, owner, origin: owner }) : branded;
}
/**
 * Finds a hidden method of the class whose code is running.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the method, including the `#`.
 * @returns The method or an error if it does not exist or the instance is of an unrelated class.
 */
function hiddenMethod(ctx, def, name) {
    const running = runningClass(ctx, name);
    if (!running.ok)
        return running;
    const owner = running.value;
    const method = owner.hiddenMethods.get(name);
    if (!method)
        return (0, result_1.fail)(`Class "${owner.name}" has no method "${name}"`);
    const branded = brand(ctx, owner, def, name);
    return branded.ok ? (0, result_1.ok)({ ...method, name, owner, origin: owner }) : branded;
}
/**
 * Checks if the running code can access a hidden field on an instance.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the field, including the `#`.
 */
function hasHiddenField(ctx, def, name) {
    const owner = (0, scope_1.frameOf)(ctx)?.owner;
    return !!owner?.hiddenFields.has(name) && ctx.client.classes.isA(def, owner.name);
}
/**
 * Checks if the running code can access a hidden method on an instance.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the method, including the `#`.
 */
function hasHiddenMethod(ctx, def, name) {
    const owner = (0, scope_1.frameOf)(ctx)?.owner;
    return !!owner?.hiddenMethods.has(name) && ctx.client.classes.isA(def, owner.name);
}
/**
 * Checks that the class of an instance is the owner of a hidden member or extends it.
 */
function brand(ctx, owner, def, name) {
    return ctx.client.classes.isA(def, owner.name)
        ? (0, result_1.ok)(owner)
        : (0, result_1.fail)(`Member "${name}" belongs to class "${owner.name}", but the instance is of class "${def.name}"`);
}
//# sourceMappingURL=hidden.js.map