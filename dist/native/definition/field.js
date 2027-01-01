"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
exports.default = new forgescript_1.NativeFunction({
    name: "$field",
    version: "1.0.0",
    description: "Declares a class field",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the field, after its modifiers",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "default",
            description: "The code that gives the default value",
            rest: false,
            type: forgescript_1.ArgType.String,
        },
    ],
    async execute(ctx) {
        const def = ctx.class;
        if (!def)
            return this.customError("$field can only be used inside $class");
        const init = this.data.fields[1];
        const { args, return: rt } = await this["resolveMultipleArgs"](ctx, 0);
        if (!this["isValidReturnType"](rt))
            return rt;
        const [name] = args;
        if (!name.trim())
            return this.error(forgescript_1.ErrorType.MissingArg, this.data.name, "name");
        const added = def.addField(name, new structures_1.Body(init ?? ""));
        if (!added.ok)
            return this.customError(added.reason);
        return this.success();
    },
});
//# sourceMappingURL=field.js.map