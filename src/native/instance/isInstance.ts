import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { isInstance } from "../../structures"

export default new NativeFunction({
    name: "$isInstance",
    version: "1.0.0",
    description: "Checks whether a variable holds an instance",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable to check",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Boolean,
    execute(ctx, [variable]) {
        return this.success(isInstance(ctx.getEnvironmentKey(variable)))
    },
})
