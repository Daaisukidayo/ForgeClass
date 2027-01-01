import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { CONSTRUCTOR } from "../../structures"
import { canReach, canWrite, unreachable } from "../../functions/access"
import { runMethod } from "../../functions/run"
import { frameOf } from "../../functions/scope"

export default new NativeFunction({
    name: "$super",
    version: "1.0.0",
    description: "Calls a parent class method",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "method",
            description: "The name of the parent method to call",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "args",
            description: "The args to call the method with",
            rest: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Unknown,
    async execute(ctx, [name, args]) {
        const frame = frameOf(ctx)
        if (!frame) return this.customError(`${this.fn.name} can only be used inside a method`)

        const { owner, instance } = frame
        if (owner.parent === null) return this.customError(`Class "${owner.name}" has no parent class`)

        // Running the constructor again could change readonly fields
        if (name === CONSTRUCTOR && !(instance && canWrite(ctx, instance))) {
            return this.customError(`${this.fn.name}[constructor] can only be used in a constructor`)
        }

        const classes = ctx.client.classes

        const parent = classes.get(owner.parent)
        if (!parent) return this.customError(`Class "${owner.name}" extends unknown class "${owner.parent}"`)

        const method = instance ? classes.findMethod(parent, name) : classes.staticMethodOf(parent, name)
        if (!method) {
            const missing = name === CONSTRUCTOR ? "constructor" : `${instance ? "" : "static "}method "${name}"`
            return this.customError(`Class "${parent.name}" has no ${missing}`)
        }
        if (!canReach(ctx, method)) return this.customError(unreachable(method, name))

        const rt = await runMethod(this, ctx, instance, method, args)
        if (!rt.success) return rt

        return this.success(rt.value)
    },
})
