"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.failureOf = failureOf;
exports.runMethod = runMethod;
exports.construct = construct;
exports.holderOf = holderOf;
exports.fillMissing = fillMissing;
exports.fieldValue = fieldValue;
exports.staticOf = staticOf;
const forgescript_1 = require("@tryforge/forgescript");
const node_async_hooks_1 = require("node:async_hooks");
const structures_1 = require("../structures");
const hidden_1 = require("./hidden");
const params_1 = require("./params");
const scope_1 = require("./scope");
const value_1 = require("./value");
/**
 * Returns the failure of a finished run or null if it succeeded.
 * A misplaced `$return`, `$break` or `$continue` becomes an error. Other failures are returned unchanged.
 * @param fn The function that ran the code.
 * @param rt The result of the run.
 * @param where The code that ran, for error messages.
 * @param allowReturn Whether the code can use `$return`.
 */
function failureOf(fn, rt, where, allowReturn = true) {
    if (rt.success || (rt.return && allowReturn))
        return null;
    if (rt.return)
        return fn.customError(`Cannot use $return in ${where}`);
    if (rt.break || rt.continue) {
        return fn.customError(`Cannot use $${rt.break ? "break" : "continue"} outside of a loop in ${where}`);
    }
    return rt;
}
/**
 * Returns the message of a compile error without the Markdown that ForgeScript adds.
 */
function reasonOf(err) {
    const message = err instanceof Error ? err.message : String(err);
    return message.replace(/^> |\*\*`|`\*\*/g, "").replace(/\\([\\`])/g, "$1");
}
/**
 * Runs a body in a scope and returns its output or the value of `$return`.
 */
async function runIn(fn, scope, body, where, allowReturn = true) {
    let code;
    try {
        code = body.code;
    }
    catch (err) {
        return fn.customError(`Could not compile ${where}: ${reasonOf(err)}`);
    }
    const rt = await fn["resolveCode"](scope, code);
    return failureOf(fn, rt, where, allowReturn) ?? new forgescript_1.Return(forgescript_1.ReturnType.Success, rt.value);
}
/**
 * Clones a context and sets `this` to the instance. Static code gets no `this`.
 */
function scopeFor(ctx, instance) {
    const scope = ctx.clone();
    if (instance)
        scope.setEnvironmentKey("this", instance);
    else
        scope.deleteEnvironmentKey("this");
    return scope;
}
/**
 * Checks and converts the args of a method, then runs it with `this` and its params as variables.
 * @param fn The function that runs the method.
 * @param ctx The context of the caller.
 * @param instance The instance to run on, or null for a static method.
 * @param method The method to run.
 * @param args The args to pass to the method.
 */
async function runMethod(fn, ctx, instance, method, args) {
    const where = method.owner.describeMethod(method.name);
    const { min, max } = (0, params_1.arityOf)(method.params);
    if (args.length < min || args.length > max) {
        const short = args.length < min;
        const wanted = min === max ? `${min}` : short ? `at least ${min}` : `at most ${max}`;
        const count = short ? min : max;
        return fn.customError(`Calling ${where} requires ${wanted} argument${count === 1 ? "" : "s"}, received ${args.length}`);
    }
    const scope = scopeFor(ctx, instance);
    const frame = (0, scope_1.enter)(scope, { owner: method.owner, instance, method: method.name });
    try {
        // Cleared before any default runs, so that none reads a variable of the caller with the same name
        for (const { name } of method.params)
            scope.setEnvironmentKey(name, undefined);
        for (const [i, param] of method.params.entries()) {
            const rt = param.default && !args[i]
                ? await defaultOf(fn, scope, param, param.default, where)
                : await (0, params_1.argOf)(fn, ctx, param, args.slice(i), where);
            if (!rt.success)
                return rt;
            scope.setEnvironmentKey(param.name, rt.value);
        }
        return await runIn(fn, scope, method.body, where);
    }
    finally {
        frame.ended = true;
    }
}
/**
 * Runs the default of a param as code of the method and converts its output like an arg.
 */
async function defaultOf(fn, scope, param, body, where) {
    const rt = await runIn(fn, scope, body, `the default of param "${param.name}" of ${where}`, false);
    return rt.success ? (0, params_1.convert)(fn, scope, param, String(rt.value ?? ""), where) : rt;
}
/**
 * Creates an instance of a class. Runs the field defaults, starting with the topmost parent, then the constructor.
 * @param fn The function that creates the instance.
 * @param ctx The context of the caller.
 * @param def The class to create an instance of.
 * @param args The args to pass to the constructor.
 */
async function construct(fn, ctx, def, args) {
    const classes = ctx.client.classes;
    const instance = { [structures_1.CLASS_KEY]: def.name };
    const hidden = classes.hiddenOf(instance);
    const defaults = classes.defaultsOf(def);
    const set = ({ name, owner }, value) => {
        if ((0, structures_1.isHidden)(name))
            hidden.set((0, hidden_1.slotOf)(owner, name), value);
        else
            instance[name] = value;
    };
    // Every field exists from the start, so a default that reads a later one gets an empty value
    for (const field of defaults)
        set(field);
    const filled = await fill(fn, ctx, instance, defaults, set);
    if (!filled.success)
        return filled;
    const constructor = classes.findMethod(def, structures_1.CONSTRUCTOR);
    if (constructor) {
        const rt = await runMethod(fn, ctx, instance, constructor, args);
        if (!rt.success)
            return rt;
    }
    else if (args.length) {
        return fn.customError(`Class "${def.name}" has no constructor and takes no arguments, received ${args.length}`);
    }
    return new forgescript_1.Return(forgescript_1.ReturnType.Success, instance);
}
/**
 * Runs the given defaults in order and passes their values to `set`.
 */
async function fill(fn, ctx, instance, defaults, set) {
    const shared = scopeFor(ctx, instance);
    for (const field of defaults) {
        const { name, owner, body } = field;
        // Code left in $async keeps the context of its default, so each default gets its own with shared variables
        const scope = shared.clone(undefined, true);
        (0, scope_1.enter)(scope, { owner, instance, method: null });
        const rt = await runIn(fn, scope, body, `the default of field "${owner.name}.${name}"`, false);
        if (!rt.success)
            return rt;
        set(field, (0, value_1.parseValue)(String(rt.value ?? "")));
    }
    return new forgescript_1.Return(forgescript_1.ReturnType.Success, instance);
}
// Holds the missing fields of a saved instance while their defaults run, so the instance gets only finished values.
// Each read that runs the defaults has its own draft
const drafts = new node_async_hooks_1.AsyncLocalStorage();
/**
 * Returns the object to read and set a field on. This is the instance, or a draft for the missing fields of a saved
 * instance while its defaults run.
 * @param instance The instance the field belongs to.
 * @param name The name of the field.
 */
function holderOf(instance, name) {
    const draft = drafts.getStore()?.get(instance);
    return draft && Object.hasOwn(draft, name) ? draft : instance;
}
/**
 * Sets missing fields of a saved instance to their defaults. Fields can be missing if the class got them later.
 * A field whose default fails stays missing, so the next read runs the default again.
 * @param fn The function that reads the instance.
 * @param ctx The context of the caller.
 * @param found The instance with its class.
 */
async function fillMissing(fn, ctx, { instance, def }) {
    const missing = ctx.client.classes
        .defaultsOf(def)
        .filter(({ name }) => !(0, structures_1.isHidden)(name) && !Object.hasOwn(instance, name));
    const running = drafts.getStore();
    const outer = running?.get(instance) ?? {};
    // A default that reads a later field gets an empty value, as in $new
    if (!missing.length || Object.keys(outer).length)
        return new forgescript_1.Return(forgescript_1.ReturnType.Success, instance);
    const draft = Object.fromEntries(missing.map(({ name }) => [name, undefined]));
    return drafts
        .run(new Map(running).set(instance, draft), () => fill(fn, ctx, instance, missing, ({ name }, value) => {
        delete draft[name];
        // Other code may have set the field in the meantime
        if (!Object.hasOwn(instance, name))
            instance[name] = value;
    }))
        .finally(() => {
        // Code left in $setTimeout or $async still has the draft and would use it instead of the instance
        for (const { name } of missing)
            delete draft[name];
    });
}
/**
 * Returns the value of an instance field. A field missing from a saved instance gets its default first.
 * A missing hidden field causes an error instead.
 * @param fn The function that reads the field.
 * @param ctx The context of the caller.
 * @param found The instance with its class.
 * @param name The name of the field.
 * @param owner The class that declares the field.
 */
async function fieldValue(fn, ctx, found, name, owner) {
    const { instance } = found;
    if ((0, structures_1.isHidden)(name)) {
        const hidden = ctx.client.classes.hiddenOf(instance);
        const slot = (0, hidden_1.slotOf)(owner, name);
        // An empty value would let a check like $if[$env[pin]==$getField[this;#pin]] pass
        return hidden.has(slot)
            ? new forgescript_1.Return(forgescript_1.ReturnType.Success, hidden.get(slot))
            : fn.customError(`Field "${owner.name}.${name}" was not saved with the instance and must be set before it is read`);
    }
    if (!Object.hasOwn(instance, name)) {
        const rt = await fillMissing(fn, ctx, found);
        if (!rt.success)
            return rt;
    }
    return new forgescript_1.Return(forgescript_1.ReturnType.Success, holderOf(instance, name)[name]);
}
// Tracks the static fields being filled, so a default that reads its own field fails instead of looping
const filling = new node_async_hooks_1.AsyncLocalStorage();
/**
 * Returns the value of a static field, running its default on first use.
 * @param fn The function that reads the field.
 * @param ctx The context of the caller.
 * @param owner The class that declares the field.
 * @param name The name of the field.
 * @param body The default of the field.
 */
async function staticOf(fn, ctx, owner, name, body) {
    if (owner.statics.has(name))
        return new forgescript_1.Return(forgescript_1.ReturnType.Success, owner.statics.get(name));
    const where = `${owner.name}.${name}`;
    if (filling.getStore()?.has(where))
        return fn.customError(`Static field "${where}" cannot be read in its own default`);
    const scope = scopeFor(ctx, null);
    (0, scope_1.enter)(scope, { owner, instance: null, method: null });
    const rt = await filling.run(new Set(filling.getStore()).add(where), () => runIn(fn, scope, body, `the default of static field "${where}"`, false));
    if (!rt.success)
        return rt;
    if (!owner.statics.has(name))
        owner.statics.set(name, (0, value_1.parseValue)(String(rt.value ?? "")));
    return new forgescript_1.Return(forgescript_1.ReturnType.Success, owner.statics.get(name));
}
//# sourceMappingURL=run.js.map