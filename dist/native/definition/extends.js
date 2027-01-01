"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
exports.default = new forgescript_1.NativeFunction({
    name: "$extends",
    version: "1.0.0",
    description: "Sets the parent class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "parent",
            description: "The name of the parent class",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    execute(ctx, [parent]) {
        const def = ctx.class;
        if (!def)
            return this.customError("$extends can only be used inside $class");
        if (!parent.trim())
            return this.error(forgescript_1.ErrorType.MissingArg, this.data.name, "parent");
        const extended = def.extend(parent);
        if (!extended.ok)
            return this.customError(extended.reason);
        return this.success();
    },
});
//# sourceMappingURL=extends.js.map