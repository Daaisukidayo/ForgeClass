"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
exports.default = new forgescript_1.NativeFunction({
    name: "$classParent",
    version: "1.0.0",
    description: "Returns the parent class name",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "class",
            description: "The name of the class",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.String,
    execute(ctx, [name]) {
        const def = ctx.client.classes.get(name);
        if (!def)
            return this.error(forgescript_1.ErrorType.UnknownXName, "class", name);
        return this.success(def.parent);
    },
});
//# sourceMappingURL=classParent.js.map