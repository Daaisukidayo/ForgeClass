"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
const access_1 = require("../../functions/access");
const lookup_1 = require("../../functions/lookup");
const run_1 = require("../../functions/run");
exports.default = new forgescript_1.NativeFunction({
    name: "$instanceFields",
    version: "1.0.0",
    description: "Returns the fields of an instance as a JSON object",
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
    output: forgescript_1.ArgType.Json,
    async execute(ctx, [variable]) {
        const found = (0, lookup_1.instanceIn)(ctx, variable);
        if (!found.ok)
            return this.customError(found.reason);
        const { instance, def } = found.value;
        const filled = await (0, run_1.fillMissing)(this, ctx, found.value);
        if (!filled.success)
            return filled;
        const shown = Object.entries((0, structures_1.fieldsOf)(instance)).filter(([name]) => {
            const member = ctx.client.classes.fieldOf(def, name);
            return !member || (0, access_1.canReach)(ctx, member);
        });
        return this.successJSON(Object.fromEntries(shown));
    },
});
//# sourceMappingURL=instanceFields.js.map