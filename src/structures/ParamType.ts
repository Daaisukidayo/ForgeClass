import { ArgType } from "@tryforge/forgescript"

/**
 * The types supported by params: the arg types of ForgeScript and `Instance`.
 */
export const ParamType: typeof ArgType & {
    /** An instance held by a variable of the caller. The method gets the same object, not a copy. */
    Instance: "Instance"
} = { ...ArgType, Instance: "Instance" }
