"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClassManager = void 0;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const structures_1 = require("../structures");
const declaration_1 = require("../functions/declaration");
const hidden_1 = require("../functions/hidden");
const result_1 = require("../functions/result");
/**
 * The manager of the classes, available as `client.classes`.
 * Spaces and line breaks around class names are ignored.
 */
class ClassManager {
    classes = new Map();
    hidden = new WeakMap();
    /** The full paths of the folders loaded by `load()`. */
    folders = new Set();
    /** The classes loaded from these folders. */
    loaded = [];
    /**
     * @internal Returns the hidden field values of an instance by their `slotOf` keys.
     * @param instance The instance to pull values from.
     */
    hiddenOf(instance) {
        let slots = this.hidden.get(instance);
        if (!slots)
            this.hidden.set(instance, (slots = new Map()));
        return slots;
    }
    /**
     * Returns a class or null if it is not declared.
     * @param name The name of the class.
     */
    get(name) {
        return this.classes.get(name.trim()) ?? null;
    }
    /**
     * Checks if a class is declared.
     * @param name The name of the class.
     */
    has(name) {
        return this.classes.has(name.trim());
    }
    /**
     * Returns the names of all classes.
     */
    get names() {
        return [...this.classes.keys()];
    }
    /**
     * Deletes all classes and forgets the loaded folders, so `reload()` no longer loads them.
     */
    clear() {
        this.classes.clear();
        this.folders.clear();
        this.loaded = [];
    }
    /**
     * Adds or replaces classes in any order. If any class is invalid, none of them are added.
     * @param defs The classes to define.
     * @returns An error if a name is missing or repeated, a parent is unknown, classes extend each other in a circle
     * or a class cannot redeclare an inherited member.
     */
    define(...defs) {
        const named = namesOf(defs);
        if (!named.ok)
            return named;
        const names = named.value;
        const before = new Map(this.classes);
        for (const def of defs)
            this.classes.set(def.name, def);
        // A replaced class can reduce the access of a member that the classes extending it declare again
        const descendants = [...this.classes.values()].filter((def) => !names.has(def.name) && this.chainOf(def).some((owner) => names.has(owner.name)));
        for (const def of [...defs, ...descendants]) {
            let checked = this.checkParents(def);
            if (checked.ok)
                checked = this.checkMembers(def);
            if (checked.ok)
                continue;
            this.restore(before);
            return checked;
        }
        return result_1.done;
    }
    /**
     * Restores the classes from before a failed change.
     */
    restore(before) {
        this.classes.clear();
        for (const [name, def] of before)
            this.classes.set(name, def);
    }
    /**
     * Adds or replaces classes. If any class is invalid, throws an error and adds none of them.
     * @param options The classes to add, as plain objects or `CustomClass` instances.
     */
    add(...options) {
        const defs = flatten(options).map((option) => unwrap(definitionOf(this.resolve(option).data)));
        unwrap(this.define(...defs));
    }
    /**
     * Resolves a plain object to a `CustomClass` and returns an existing one as it is.
     * @param option The class to resolve.
     */
    resolve(option) {
        return option instanceof structures_1.CustomClass ? option : new structures_1.CustomClass(option);
    }
    /**
     * Loads the classes exported by the `.js` files in a folder and its subfolders.
     * If any class is invalid, throws an error and adds none of them.
     * @param dir The path of the folder, relative to the working directory.
     */
    load(dir) {
        const root = (0, node_path_1.resolve)(dir);
        const defs = this.read(root);
        unwrap(this.define(...defs));
        this.folders.add(root);
        this.loaded.push(...defs);
    }
    /**
     * Creates the classes exported by the files in a folder without adding them. Throws on the first invalid class.
     */
    read(root) {
        const defs = filesIn(root).flatMap((file) => {
            const loaded = require((0, node_path_1.join)(root, file));
            if (Object.keys(loaded).length === 0)
                return [];
            return flatten([loaded.default ?? loaded]).map((option) => unwrap(definitionOf(this.resolve(option).data, file), file));
        });
        unwrap(namesOf(defs));
        return defs;
    }
    /**
     * Reloads the class files from all folders loaded by `load()` and the JSON files they require from there.
     * Classes removed from the files are deleted. Classes declared in other ways are kept.
     * Throws an error and keeps the previous classes if any class is invalid or extends a deleted one.
     * ES modules are not reloaded because Node.js does not read them again.
     */
    reload() {
        const roots = [...this.folders];
        // Cleared for all folders first because their files can require each other
        for (const root of roots) {
            // A linked file is cached under its real path, which can be outside the folder
            for (const file of filesIn(root))
                delete require.cache[require.resolve((0, node_path_1.join)(root, file))];
            // The cache also holds JSON and deleted files that the class files require
            const folder = (0, node_fs_1.realpathSync)(root) + node_path_1.sep;
            for (const path of Object.keys(require.cache)) {
                if (path.startsWith(folder))
                    delete require.cache[path];
            }
        }
        const loaded = roots.flatMap((root) => this.read(root));
        const before = new Map(this.classes);
        for (const def of this.loaded) {
            // The class may have been declared again in another way
            if (this.get(def.name) === def)
                this.classes.delete(def.name);
        }
        // A class from a later folder replaces one with the same name from an earlier folder
        const defs = new Map(loaded.filter(({ name }) => !this.classes.has(name)).map((def) => [def.name, def]));
        try {
            unwrap(this.define(...defs.values()));
            for (const def of this.classes.values())
                unwrap(this.checkParents(def));
        }
        catch (err) {
            this.restore(before);
            throw err;
        }
        this.loaded = loaded;
    }
    /**
     * Deletes a class.
     * @param name The name of the class.
     * @returns Whether the class existed or an error if other classes extend it.
     */
    delete(name) {
        const def = this.get(name);
        if (!def)
            return (0, result_1.ok)(false);
        const children = this.childrenOf(def.name);
        if (children.length) {
            const names = children.map((child) => `"${child}"`).join(", ");
            return (0, result_1.fail)(`Cannot delete class "${def.name}" because it is extended by ${names}`);
        }
        this.classes.delete(def.name);
        return (0, result_1.ok)(true);
    }
    /**
     * Returns the names of the classes that directly extend a class.
     * @param name The name of the parent class.
     */
    childrenOf(name) {
        return [...this.classes.values()].filter((def) => def.parent === name.trim()).map((def) => def.name);
    }
    /**
     * Returns a class followed by its parents, nearest first. Stops at a parent that is not declared.
     * @param def The class to start from.
     */
    chainOf(def) {
        const chain = [def];
        const seen = new Set([def.name]);
        for (let parent = def.parent; parent !== null && !seen.has(parent);) {
            const found = this.classes.get(parent);
            if (!found)
                break;
            chain.push(found);
            seen.add(parent);
            parent = found.parent;
        }
        return chain;
    }
    /**
     * Finds an instance method or the constructor, including inherited ones. Hidden methods are not included.
     * @param def The class to search.
     * @param name The name of the method.
     */
    findMethod(def, name) {
        return this.memberOf(def, name, (owner) => owner.methods);
    }
    /**
     * Finds a static method, including inherited ones.
     * @param def The class to search.
     * @param name The name of the method.
     */
    staticMethodOf(def, name) {
        return this.staticMemberOf(def, name, (owner) => owner.staticMethods);
    }
    /**
     * Finds an instance field, including inherited ones. Hidden fields are not included.
     * @param def The class to search.
     * @param name The name of the field.
     */
    fieldOf(def, name) {
        return this.memberOf(def, name, (owner) => owner.fields);
    }
    /**
     * Finds a static field, including inherited ones.
     * @param def The class to search.
     * @param name The name of the field.
     */
    staticFieldOf(def, name) {
        return this.staticMemberOf(def, name, (owner) => owner.staticFields);
    }
    /**
     * Returns the names of the public instance fields in the order of `fieldsOf`, including inherited ones.
     * @param def The class to read.
     */
    fieldNamesOf(def) {
        return [...this.fieldsOf(def)].filter(([, field]) => field.access === "public").map(([name]) => name);
    }
    /**
     * Returns the names of the public instance methods without the constructor, including inherited ones.
     * @param def The class to read.
     */
    methodNamesOf(def) {
        return this.publicNamesOf(def, (owner) => owner.methods);
    }
    /**
     * Returns the names of the public static fields, including inherited ones.
     * @param def The class to read.
     */
    staticFieldNamesOf(def) {
        return this.publicNamesOf(def, (owner) => owner.staticFields);
    }
    /**
     * Returns the names of the public static methods, including inherited ones.
     * @param def The class to read.
     */
    staticMethodNamesOf(def) {
        return this.publicNamesOf(def, (owner) => owner.staticMethods);
    }
    /**
     * Returns the names of public members, starting with those of the class itself.
     */
    publicNamesOf(def, members) {
        const found = new Map();
        for (const owner of this.chainOf(def)) {
            for (const [name, { access }] of members(owner)) {
                // A private static member hides a parent's public one
                if (!found.has(name))
                    found.set(name, access);
            }
        }
        return [...found.keys()].filter((name) => name !== structures_1.CONSTRUCTOR && found.get(name) === "public");
    }
    /**
     * Returns the instance fields with the classes that declare them. Fields of the parents come first.
     * A redeclared field keeps the position it has in the parent.
     * @param def The class to read.
     */
    fieldsOf(def) {
        const fields = new Map();
        for (const owner of this.chainOf(def).reverse()) {
            for (const [name, field] of owner.fields) {
                fields.set(name, { ...field, owner, origin: fields.get(name)?.origin ?? owner });
            }
        }
        return fields;
    }
    /**
     * Returns the defaults that `$new` runs, in the order of `fieldsOf`.
     * Hidden fields are placed where their class declares them.
     * @param def The class to read.
     */
    defaultsOf(def) {
        const defaults = new Map();
        for (const owner of this.chainOf(def).reverse()) {
            for (const [name, field] of owner.allFields) {
                defaults.set((0, structures_1.isHidden)(name) ? (0, hidden_1.slotOf)(owner, name) : name, { ...field, name, owner });
            }
        }
        return [...defaults.values()];
    }
    /**
     * Checks if a class or any of its parents declares an instance field.
     * @param def The class to search.
     * @param field The name of the field.
     */
    declares(def, field) {
        return this.fieldOf(def, field) !== null;
    }
    /**
     * Finds a member in the nearest class of the chain that declares it.
     */
    memberOf(def, name, members) {
        const owners = this.chainOf(def).filter((owner) => members(owner).has(name));
        if (!owners.length)
            return null;
        return { ...members(owners[0]).get(name), name, owner: owners[0], origin: owners.at(-1) };
    }
    /**
     * Finds a static member. A child that declares it again gets a separate member instead of overriding it.
     */
    staticMemberOf(def, name, members) {
        const found = this.memberOf(def, name, members);
        return found && { ...found, origin: found.owner };
    }
    /**
     * Checks if a class is the given one or extends it.
     * @param def The class to check.
     * @param ancestor The name of the class to look for.
     */
    isA(def, ancestor) {
        const name = ancestor.trim();
        return this.chainOf(def).some((owner) => owner.name === name);
    }
    /**
     * Checks that all parents are declared and do not extend each other in a circle.
     */
    checkParents(def) {
        const seen = [def.name];
        let current = def;
        while (current.parent !== null) {
            const parent = current.parent;
            if (seen.includes(parent)) {
                return (0, result_1.fail)(`Classes extend each other in a circle: ${[...seen, parent].join(" → ")}`);
            }
            const found = this.classes.get(parent);
            if (!found)
                return (0, result_1.fail)(`Class "${current.name}" extends unknown class "${parent}"`);
            seen.push(parent);
            current = found;
        }
        return result_1.done;
    }
    /**
     * Checks that a class does not redeclare a private member of a parent or reduce the access of an inherited one.
     */
    checkMembers(def) {
        const parents = this.chainOf(def).slice(1);
        for (const kind of ["fields", "methods"]) {
            for (const [name, { access }] of def[kind]) {
                const owner = parents.find((parent) => parent[kind].has(name));
                if (!owner)
                    continue;
                const inherited = owner[kind].get(name).access;
                if (inherited === "private") {
                    return (0, result_1.fail)(`Class "${def.name}" cannot declare member "${name}" because it is private in class "${owner.name}"`);
                }
                if (declaration_1.ACCESS.indexOf(access) > declaration_1.ACCESS.indexOf(inherited)) {
                    return (0, result_1.fail)(`Member "${def.name}.${name}" cannot be ${access} because it is ${inherited} in class "${owner.name}"`);
                }
            }
        }
        return result_1.done;
    }
}
exports.ClassManager = ClassManager;
/**
 * Returns the value of a result or throws its error.
 * @param file The path of the class file for the error message.
 */
function unwrap(result, file) {
    if (!result.ok)
        throw new Error(`[ForgeClass] ${file ? `${file}: ` : ""}${result.reason}`);
    return result.value;
}
/**
 * Returns the names of classes that are declared together or an error if one is missing or repeated.
 */
function namesOf(defs) {
    const names = new Set();
    for (const { name } of defs) {
        if (!name)
            return (0, result_1.fail)("A class is missing its name");
        if (names.has(name))
            return (0, result_1.fail)(`Cannot declare class "${name}" twice`);
        names.add(name);
    }
    return (0, result_1.ok)(names);
}
/**
 * Returns the relative paths of the `.js` files in a folder and its subfolders.
 */
const filesIn = (root) => (0, node_fs_1.readdirSync)(root, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".js"));
/**
 * Flattens nested arrays of classes.
 */
const flatten = (options) => options.flat(Infinity);
/**
 * Creates a class from its data.
 * @param file The path of the class file for compile errors.
 */
function definitionOf(data, file) {
    if (typeof data?.name !== "string" || !data.name.trim())
        return (0, result_1.fail)("A class is missing its name");
    const def = new structures_1.ClassDefinition(data.name);
    if (data.extends !== undefined) {
        const extended = def.extend(data.extends);
        if (!extended.ok)
            return extended;
    }
    for (const [name, value] of Object.entries(data.fields ?? {})) {
        if (!isDefault(value)) {
            return (0, result_1.fail)(`Field "${def.name}.${name}" can only default to strings, numbers, booleans, null, arrays and objects`);
        }
        const added = def.addField(name, structures_1.Body.of(value, file));
        if (!added.ok)
            return added;
    }
    for (const [name, method] of Object.entries(data.methods ?? {})) {
        const { params = [], code } = typeof method === "string" ? { code: method } : (method ?? {});
        if (typeof code !== "string") {
            const label = def.describeMethod(name);
            return (0, result_1.fail)(`${label[0].toUpperCase()}${label.slice(1)} is missing its code`);
        }
        if (!Array.isArray(params)) {
            return (0, result_1.fail)(`Could not declare ${def.describeMethod(name)}: The params must be an array`);
        }
        const inputs = [];
        for (const param of params) {
            const input = inputOf(param, file);
            if (!input.ok)
                return (0, result_1.fail)(`Could not declare ${def.describeMethod(name)}: ${input.reason}`);
            inputs.push(input.value);
        }
        const added = def.addMethod(name, inputs, new structures_1.Body(code, file));
        if (!added.ok)
            return added;
    }
    return (0, result_1.ok)(def);
}
/**
 * Creates a param input from the data in a class file, turning its default into code.
 */
function inputOf(param, file) {
    if (typeof param === "string")
        return (0, result_1.ok)(param);
    const { default: value, ...data } = param ?? {};
    if (value === undefined)
        return (0, result_1.ok)(data);
    return isDefault(value)
        ? (0, result_1.ok)({ ...data, default: structures_1.Body.of(value, file) })
        : (0, result_1.fail)(`Param "${data.name}" can only default to strings, numbers, booleans, null, arrays and objects`);
}
/**
 * Checks if a value is a string, number, boolean, null or an array or plain object of them.
 */
function isDefault(value, parents = []) {
    if (value === null || ["string", "number", "boolean"].includes(typeof value))
        return true;
    if (typeof value !== "object" || parents.includes(value))
        return false;
    const proto = Object.getPrototypeOf(value);
    if (!Array.isArray(value) && proto !== Object.prototype && proto !== null)
        return false;
    return Object.values(value).every((item) => isDefault(item, [...parents, value]));
}
//# sourceMappingURL=ClassManager.js.map