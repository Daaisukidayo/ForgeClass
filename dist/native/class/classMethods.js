"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
exports.default = new forgescript_1.NativeFunction({
    name: "$classMethods",
    version: "1.0.0",
    description: "Returns the public methods of a class as a JSON array",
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
    output: forgescript_1.ArgType.Json,
    execute(ctx, [name]) {
        const classes = ctx.client.classes;
        const def = classes.get(name);
        if (!def)
            return this.error(forgescript_1.ErrorType.UnknownXName, "class", name);
        return this.successJSON(classes.methodNamesOf(def));
    },
});
//# sourceMappingURL=classMethods.js.map