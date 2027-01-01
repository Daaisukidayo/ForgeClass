"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const access_1 = require("../../functions/access");
const value_1 = require("../../functions/value");
exports.default = new forgescript_1.NativeFunction({
    name: "$setStatic",
    version: "1.1.0",
    description: "Sets a static field of a class",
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
            description: "The name of the static field to set",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "value",
            description: "The new value of the field",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    execute(ctx, [name, field, value]) {
        const def = ctx.client.classes.get(name);
        if (!def)
            return this.error(forgescript_1.ErrorType.UnknownXName, "class", name);
        const member = ctx.client.classes.staticFieldOf(def, field);
        if (!member)
            return this.customError(`Class "${def.name}" has no static field "${field}"`);
        if (!(0, access_1.canReach)(ctx, member))
            return this.customError((0, access_1.unreachable)(member, field));
        if (member.readonly)
            return this.customError(`Static field "${member.owner.name}.${field}" is readonly`);
        member.owner.statics.set(field, (0, value_1.parseValue)(value));
        return this.success();
    },
});
//# sourceMappingURL=setStatic.js.map