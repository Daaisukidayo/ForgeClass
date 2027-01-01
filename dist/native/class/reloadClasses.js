"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
exports.default = new forgescript_1.NativeFunction({
    name: "$reloadClasses",
    version: "1.3.0",
    description: "Reloads all class files",
    unwrap: false,
    execute(ctx) {
        try {
            ctx.client.classes.reload();
        }
        catch (err) {
            ctx.noop(err);
        }
        return this.success();
    },
});
//# sourceMappingURL=reloadClasses.js.map