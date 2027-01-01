"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
exports.default = new forgescript_1.NativeFunction({
    name: "$instanceOf",
    version: "1.0.0",
    description: "Checks whether a variable holds an instance of a class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable to check",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "class",
            description: "The name of the class to check for",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.Boolean,
    execute(ctx, [variable, name]) {
        const value = ctx.getEnvironmentKey(variable);
        if (!(0, structures_1.isInstance)(value))
            return this.success(false);
        const classes = ctx.client.classes;
        const def = classes.get(value[structures_1.CLASS_KEY]);
        return this.success(def !== null && classes.isA(def, name));
    },
});
//# sourceMappingURL=instanceOf.js.map