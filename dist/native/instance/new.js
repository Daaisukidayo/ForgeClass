"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const checkName_1 = require("../../functions/checkName");
const run_1 = require("../../functions/run");
exports.default = new forgescript_1.NativeFunction({
    name: "$new",
    version: "1.0.0",
    description: "Creates an instance of a class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable to store the instance in",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "class",
            description: "The name of the class",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "args",
            description: "The args to call the constructor with",
            rest: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    async execute(ctx, [variable, name, args]) {
        if (!variable)
            return this.error(forgescript_1.ErrorType.MissingArg, this.data.name, "variable");
        const checked = (0, checkName_1.checkName)(variable, "a variable name");
        if (!checked.ok)
            return this.customError(checked.reason);
        if (variable === "this")
            return this.customError(`Cannot use "this" as a variable name because it holds the instance`);
        const classes = ctx.client.classes;
        const def = classes.get(name);
        if (!def)
            return this.error(forgescript_1.ErrorType.UnknownXName, "class", name);
        const built = await (0, run_1.construct)(this, ctx, def, args);
        if (!built.success)
            return built;
        ctx.setEnvironmentKey(variable, built.value);
        return this.success();
    },
});
//# sourceMappingURL=new.js.map