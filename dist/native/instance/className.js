"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
exports.default = new forgescript_1.NativeFunction({
    name: "$className",
    version: "1.0.0",
    description: "Returns the class name of an instance",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable holding the instance",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.String,
    execute(ctx, [variable]) {
        const value = ctx.getEnvironmentKey(variable);
        if (!(0, structures_1.isInstance)(value))
            return this.customError(`Variable "${variable}" does not hold a class instance`);
        return this.success(value[structures_1.CLASS_KEY]);
    },
});
//# sourceMappingURL=className.js.map