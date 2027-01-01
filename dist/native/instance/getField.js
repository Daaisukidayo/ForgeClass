"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const access_1 = require("../../functions/access");
const lookup_1 = require("../../functions/lookup");
const nested_1 = require("../../functions/nested");
const run_1 = require("../../functions/run");
const value_1 = require("../../functions/value");
exports.default = new forgescript_1.NativeFunction({
    name: "$getField",
    version: "1.0.0",
    description: "Returns a field of an instance",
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
        {
            name: "field",
            description: "The name of the field to return",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "keys",
            description: "The keys to traverse inside the field",
            rest: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.Unknown,
    async execute(ctx, [variable, name, keys]) {
        const found = (0, lookup_1.instanceIn)(ctx, variable);
        if (!found.ok)
            return this.customError(found.reason);
        const field = (0, access_1.reachField)(ctx, found.value.def, name);
        if (!field.ok)
            return this.customError(field.reason);
        const rt = await (0, run_1.fieldValue)(this, ctx, found.value, name, field.value.owner);
        if (!rt.success)
            return rt;
        return this.success((0, value_1.toText)((0, nested_1.valueAt)(rt.value, keys)) ?? null);
    },
});
//# sourceMappingURL=getField.js.map