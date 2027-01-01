"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const access_1 = require("../../functions/access");
const run_1 = require("../../functions/run");
const value_1 = require("../../functions/value");
exports.default = new forgescript_1.NativeFunction({
    name: "$getStatic",
    version: "1.1.0",
    description: "Returns a static field of a class",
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
        {
            name: "field",
            description: "The name of the static field to return",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.Unknown,
    async execute(ctx, [name, field]) {
        const def = ctx.client.classes.get(name);
        if (!def)
            return this.error(forgescript_1.ErrorType.UnknownXName, "class", name);
        const member = ctx.client.classes.staticFieldOf(def, field);
        if (!member)
            return this.customError(`Class "${def.name}" has no static field "${field}"`);
        if (!(0, access_1.canReach)(ctx, member))
            return this.customError((0, access_1.unreachable)(member, field));
        const rt = await (0, run_1.staticOf)(this, ctx, member.owner, field, member.body);
        if (!rt.success)
            return rt;
        return this.success((0, value_1.toText)(rt.value) ?? null);
    },
});
//# sourceMappingURL=getStatic.js.map