"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.instanceIn = instanceIn;
const structures_1 = require("../structures");
const result_1 = require("./result");
/**
 * Finds the instance in a variable.
 * @param ctx The context to read the variable from.
 * @param variable The name of the variable.
 * @returns The instance with its class or an error if there is no instance or its class is not declared.
 */
function instanceIn(ctx, variable) {
    const value = ctx.getEnvironmentKey(variable);
    if (!(0, structures_1.isInstance)(value))
        return (0, result_1.fail)(`Variable "${variable}" does not hold a class instance`);
    const def = ctx.client.classes.get(value[structures_1.CLASS_KEY]);
    if (!def)
        return (0, result_1.fail)(`Variable "${variable}" holds an instance of unknown class "${value[structures_1.CLASS_KEY]}"`);
    return (0, result_1.ok)({ instance: value, def });
}
//# sourceMappingURL=lookup.js.map