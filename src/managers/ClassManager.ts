import type { RecursiveArray } from "@tryforge/forgescript"
import { readdirSync, realpathSync } from "node:fs"
import { join, resolve as resolvePath, sep } from "node:path"
import { Body, ClassDefinition, CONSTRUCTOR, CustomClass, IField, IInstance, IMethod, isHidden } from "../structures"
import { ACCESS, Access } from "../functions/declaration"
import { slotOf } from "../functions/hidden"
import { ParamInput } from "../functions/params"
import { done, fail, ok, Result } from "../functions/result"
import { FieldDefault, IClassData, IMethodData, IParamData } from "../types"

/**
 * The input accepted by `add()`.
 */
export type ClassInput = IClassData | CustomClass

/**
 * The location of a member in the inheritance chain.
 */
export interface IFound {
    /** The nearest class that declares the member. */
    owner: ClassDefinition

    /** The topmost class that declares the member, or the owner if the member is static. */
    origin: ClassDefinition
}

/**
 * A method found in the inheritance chain.
 */
export interface IFoundMethod extends IMethod, IFound {
    name: string
}

/**
 * A field found in the inheritance chain.
 */
export interface IFoundField extends IField, IFound {}

/**
 * A field default to run, with the class that declares it.
 */
export interface IDefault extends IField {
    name: string
    owner: ClassDefinition
}

/**
 * The manager of the classes, available as `client.classes`.
 * Spaces and line breaks around class names are ignored.
 */
export class ClassManager {
    private readonly classes = new Map<string, ClassDefinition>()

    private readonly hidden = new WeakMap<IInstance, Map<string, unknown>>()

    /** The full paths of the folders loaded by `load()`. */
    private readonly folders = new Set<string>()

    /** The classes loaded from these folders. */
    private loaded: ClassDefinition[] = []

    /**
     * @internal Returns the hidden field values of an instance by their `slotOf` keys.
     * @param instance The instance to pull values from.
     */
    public hiddenOf(instance: IInstance) {
        let slots = this.hidden.get(instance)
        if (!slots) this.hidden.set(instance, (slots = new Map()))

        return slots
    }

    /**
     * Returns a class or null if it is not declared.
     * @param name The name of the class.
     */
    public get(name: string) {
        return this.classes.get(name.trim()) ?? null
    }

    /**
     * Checks if a class is declared.
     * @param name The name of the class.
     */
    public has(name: string) {
        return this.classes.has(name.trim())
    }

    /**
     * Returns the names of all classes.
     */
    public get names() {
        return [...this.classes.keys()]
    }

    /**
     * Deletes all classes and forgets the loaded folders, so `reload()` no longer loads them.
     */
    public clear() {
        this.classes.clear()
        this.folders.clear()
        this.loaded = []
    }

    /**
     * Adds or replaces classes in any order. If any class is invalid, none of them are added.
     * @param defs The classes to define.
     * @returns An error if a name is missing or repeated, a parent is unknown, classes extend each other in a circle
     * or a class cannot redeclare an inherited member.
     */
    public define(...defs: ClassDefinition[]): Result<void> {
        const named = namesOf(defs)
        if (!named.ok) return named
        const names = named.value

        const before = new Map(this.classes)
        for (const def of defs) this.classes.set(def.name, def)

        // A replaced class can reduce the access of a member that the classes extending it declare again
        const descendants = [...this.classes.values()].filter(
            (def) => !names.has(def.name) && this.chainOf(def).some((owner) => names.has(owner.name))
        )

        for (const def of [...defs, ...descendants]) {
            let checked = this.checkParents(def)
            if (checked.ok) checked = this.checkMembers(def)
            if (checked.ok) continue

            this.restore(before)
            return checked
        }

        return done
    }

    /**
     * Restores the classes from before a failed change.
     */
    private restore(before: Map<string, ClassDefinition>) {
        this.classes.clear()
        for (const [name, def] of before) this.classes.set(name, def)
    }

    /**
     * Adds or replaces classes. If any class is invalid, throws an error and adds none of them.
     * @param options The classes to add, as plain objects or `CustomClass` instances.
     */
    public add(...options: RecursiveArray<ClassInput>[]) {
        const defs = flatten(options).map((option) => unwrap(definitionOf(this.resolve(option).data)))
        unwrap(this.define(...defs))
    }

    /**
     * Resolves a plain object to a `CustomClass` and returns an existing one as it is.
     * @param option The class to resolve.
     */
    public resolve(option: ClassInput) {
        return option instanceof CustomClass ? option : new CustomClass(option)
    }

    /**
     * Loads the classes exported by the `.js` files in a folder and its subfolders.
     * If any class is invalid, throws an error and adds none of them.
     * @param dir The path of the folder, relative to the working directory.
     */
    public load(dir: string) {
        const root = resolvePath(dir)

        const defs = this.read(root)
        unwrap(this.define(...defs))

        this.folders.add(root)
        this.loaded.push(...defs)
    }

    /**
     * Creates the classes exported by the files in a folder without adding them. Throws on the first invalid class.
     */
    private read(root: string) {
        const defs = filesIn(root).flatMap((file) => {
            const loaded = require(join(root, file))
            if (Object.keys(loaded).length === 0) return []

            return flatten([loaded.default ?? loaded]).map((option) =>
                unwrap(definitionOf(this.resolve(option).data, file), file)
            )
        })

        unwrap(namesOf(defs))
        return defs
    }

    /**
     * Reloads the class files from all folders loaded by `load()` and the JSON files they require from there.
     * Classes removed from the files are deleted. Classes declared in other ways are kept.
     * Throws an error and keeps the previous classes if any class is invalid or extends a deleted one.
     * ES modules are not reloaded because Node.js does not read them again.
     */
    public reload() {
        const roots = [...this.folders]

        // Cleared for all folders first because their files can require each other
        for (const root of roots) {
            // A linked file is cached under its real path, which can be outside the folder
            for (const file of filesIn(root)) delete require.cache[require.resolve(join(root, file))]

            // The cache also holds JSON and deleted files that the class files require
            const folder = realpathSync(root) + sep
            for (const path of Object.keys(require.cache)) {
                if (path.startsWith(folder)) delete require.cache[path]
            }
        }

        const loaded = roots.flatMap((root) => this.read(root))
        const before = new Map(this.classes)

        for (const def of this.loaded) {
            // The class may have been declared again in another way
            if (this.get(def.name) === def) this.classes.delete(def.name)
        }

        // A class from a later folder replaces one with the same name from an earlier folder
        const defs = new Map(loaded.filter(({ name }) => !this.classes.has(name)).map((def) => [def.name, def]))

        try {
            unwrap(this.define(...defs.values()))
            for (const def of this.classes.values()) unwrap(this.checkParents(def))
        } catch (err) {
            this.restore(before)
            throw err
        }

        this.loaded = loaded
    }

    /**
     * Deletes a class.
     * @param name The name of the class.
     * @returns Whether the class existed or an error if other classes extend it.
     */
    public delete(name: string): Result<boolean> {
        const def = this.get(name)
        if (!def) return ok(false)

        const children = this.childrenOf(def.name)
        if (children.length) {
            const names = children.map((child) => `"${child}"`).join(", ")
            return fail(`Cannot delete class "${def.name}" because it is extended by ${names}`)
        }

        this.classes.delete(def.name)
        return ok(true)
    }

    /**
     * Returns the names of the classes that directly extend a class.
     * @param name The name of the parent class.
     */
    public childrenOf(name: string) {
        return [...this.classes.values()].filter((def) => def.parent === name.trim()).map((def) => def.name)
    }

    /**
     * Returns a class followed by its parents, nearest first. Stops at a parent that is not declared.
     * @param def The class to start from.
     */
    public chainOf(def: ClassDefinition) {
        const chain = [def]
        const seen = new Set([def.name])

        for (let parent = def.parent; parent !== null && !seen.has(parent);) {
            const found = this.classes.get(parent)
            if (!found) break

            chain.push(found)
            seen.add(parent)
            parent = found.parent
        }

        return chain
    }

    /**
     * Finds an instance method or the constructor, including inherited ones. Hidden methods are not included.
     * @param def The class to search.
     * @param name The name of the method.
     */
    public findMethod(def: ClassDefinition, name: string): IFoundMethod | null {
        return this.memberOf(def, name, (owner) => owner.methods)
    }

    /**
     * Finds a static method, including inherited ones.
     * @param def The class to search.
     * @param name The name of the method.
     */
    public staticMethodOf(def: ClassDefinition, name: string): IFoundMethod | null {
        return this.staticMemberOf(def, name, (owner) => owner.staticMethods)
    }

    /**
     * Finds an instance field, including inherited ones. Hidden fields are not included.
     * @param def The class to search.
     * @param name The name of the field.
     */
    public fieldOf(def: ClassDefinition, name: string): IFoundField | null {
        return this.memberOf(def, name, (owner) => owner.fields)
    }

    /**
     * Finds a static field, including inherited ones.
     * @param def The class to search.
     * @param name The name of the field.
     */
    public staticFieldOf(def: ClassDefinition, name: string): IFoundField | null {
        return this.staticMemberOf(def, name, (owner) => owner.staticFields)
    }

    /**
     * Returns the names of the public instance fields in the order of `fieldsOf`, including inherited ones.
     * @param def The class to read.
     */
    public fieldNamesOf(def: ClassDefinition) {
        return [...this.fieldsOf(def)].filter(([, field]) => field.access === "public").map(([name]) => name)
    }

    /**
     * Returns the names of the public instance methods without the constructor, including inherited ones.
     * @param def The class to read.
     */
    public methodNamesOf(def: ClassDefinition) {
        return this.publicNamesOf(def, (owner) => owner.methods)
    }

    /**
     * Returns the names of the public static fields, including inherited ones.
     * @param def The class to read.
     */
    public staticFieldNamesOf(def: ClassDefinition) {
        return this.publicNamesOf(def, (owner) => owner.staticFields)
    }

    /**
     * Returns the names of the public static methods, including inherited ones.
     * @param def The class to read.
     */
    public staticMethodNamesOf(def: ClassDefinition) {
        return this.publicNamesOf(def, (owner) => owner.staticMethods)
    }

    /**
     * Returns the names of public members, starting with those of the class itself.
     */
    private publicNamesOf(def: ClassDefinition, members: (owner: ClassDefinition) => Map<string, { access: Access }>) {
        const found = new Map<string, Access>()

        for (const owner of this.chainOf(def)) {
            for (const [name, { access }] of members(owner)) {
                // A private static member hides a parent's public one
                if (!found.has(name)) found.set(name, access)
            }
        }

        return [...found.keys()].filter((name) => name !== CONSTRUCTOR && found.get(name) === "public")
    }

    /**
     * Returns the instance fields with the classes that declare them. Fields of the parents come first.
     * A redeclared field keeps the position it has in the parent.
     * @param def The class to read.
     */
    public fieldsOf(def: ClassDefinition) {
        const fields = new Map<string, IFoundField>()

        for (const owner of this.chainOf(def).reverse()) {
            for (const [name, field] of owner.fields) {
                fields.set(name, { ...field, owner, origin: fields.get(name)?.origin ?? owner })
            }
        }

        return fields
    }

    /**
     * Returns the defaults that `$new` runs, in the order of `fieldsOf`.
     * Hidden fields are placed where their class declares them.
     * @param def The class to read.
     */
    public defaultsOf(def: ClassDefinition): IDefault[] {
        const defaults = new Map<string, IDefault>()

        for (const owner of this.chainOf(def).reverse()) {
            for (const [name, field] of owner.allFields) {
                defaults.set(isHidden(name) ? slotOf(owner, name) : name, { ...field, name, owner })
            }
        }

        return [...defaults.values()]
    }

    /**
     * Checks if a class or any of its parents declares an instance field.
     * @param def The class to search.
     * @param field The name of the field.
     */
    public declares(def: ClassDefinition, field: string) {
        return this.fieldOf(def, field) !== null
    }

    /**
     * Finds a member in the nearest class of the chain that declares it.
     */
    private memberOf<T>(def: ClassDefinition, name: string, members: (owner: ClassDefinition) => Map<string, T>) {
        const owners = this.chainOf(def).filter((owner) => members(owner).has(name))
        if (!owners.length) return null

        return { ...members(owners[0]).get(name)!, name, owner: owners[0], origin: owners.at(-1)! }
    }

    /**
     * Finds a static member. A child that declares it again gets a separate member instead of overriding it.
     */
    private staticMemberOf<T>(def: ClassDefinition, name: string, members: (owner: ClassDefinition) => Map<string, T>) {
        const found = this.memberOf(def, name, members)
        return found && { ...found, origin: found.owner }
    }

    /**
     * Checks if a class is the given one or extends it.
     * @param def The class to check.
     * @param ancestor The name of the class to look for.
     */
    public isA(def: ClassDefinition, ancestor: string) {
        const name = ancestor.trim()
        return this.chainOf(def).some((owner) => owner.name === name)
    }

    /**
     * Checks that all parents are declared and do not extend each other in a circle.
     */
    private checkParents(def: ClassDefinition): Result<void> {
        const seen = [def.name]
        let current = def

        while (current.parent !== null) {
            const parent = current.parent

            if (seen.includes(parent)) {
                return fail(`Classes extend each other in a circle: ${[...seen, parent].join(" → ")}`)
            }

            const found = this.classes.get(parent)
            if (!found) return fail(`Class "${current.name}" extends unknown class "${parent}"`)

            seen.push(parent)
            current = found
        }

        return done
    }

    /**
     * Checks that a class does not redeclare a private member of a parent or reduce the access of an inherited one.
     */
    private checkMembers(def: ClassDefinition): Result<void> {
        const parents = this.chainOf(def).slice(1)

        for (const kind of ["fields", "methods"] as const) {
            for (const [name, { access }] of def[kind]) {
                const owner = parents.find((parent) => parent[kind].has(name))
                if (!owner) continue

                const inherited = owner[kind].get(name)!.access

                if (inherited === "private") {
                    return fail(
                        `Class "${def.name}" cannot declare member "${name}" because it is private in class "${owner.name}"`
                    )
                }
                if (ACCESS.indexOf(access) > ACCESS.indexOf(inherited)) {
                    return fail(
                        `Member "${def.name}.${name}" cannot be ${access} because it is ${inherited} in class "${owner.name}"`
                    )
                }
            }
        }

        return done
    }
}

/**
 * Returns the value of a result or throws its error.
 * @param file The path of the class file for the error message.
 */
function unwrap<T>(result: Result<T>, file?: string) {
    if (!result.ok) throw new Error(`[ForgeClass] ${file ? `${file}: ` : ""}${result.reason}`)
    return result.value
}

/**
 * Returns the names of classes that are declared together or an error if one is missing or repeated.
 */
function namesOf(defs: ClassDefinition[]): Result<Set<string>> {
    const names = new Set<string>()

    for (const { name } of defs) {
        if (!name) return fail("A class is missing its name")
        if (names.has(name)) return fail(`Cannot declare class "${name}" twice`)

        names.add(name)
    }

    return ok(names)
}

/**
 * Returns the relative paths of the `.js` files in a folder and its subfolders.
 */
const filesIn = (root: string) =>
    readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".js"))

/**
 * Flattens nested arrays of classes.
 */
const flatten = (options: unknown[]) => options.flat(Infinity) as ClassInput[]

/**
 * Creates a class from its data.
 * @param file The path of the class file for compile errors.
 */
function definitionOf(data: IClassData, file?: string): Result<ClassDefinition> {
    if (typeof data?.name !== "string" || !data.name.trim()) return fail("A class is missing its name")

    const def = new ClassDefinition(data.name)

    if (data.extends !== undefined) {
        const extended = def.extend(data.extends)
        if (!extended.ok) return extended
    }

    for (const [name, value] of Object.entries(data.fields ?? {})) {
        if (!isDefault(value)) {
            return fail(
                `Field "${def.name}.${name}" can only default to strings, numbers, booleans, null, arrays and objects`
            )
        }

        const added = def.addField(name, Body.of(value, file))
        if (!added.ok) return added
    }

    for (const [name, method] of Object.entries(data.methods ?? {})) {
        const { params = [], code } = typeof method === "string" ? { code: method } : ((method ?? {}) as IMethodData)
        if (typeof code !== "string") {
            const label = def.describeMethod(name)
            return fail(`${label[0].toUpperCase()}${label.slice(1)} is missing its code`)
        }

        if (!Array.isArray(params)) {
            return fail(`Could not declare ${def.describeMethod(name)}: The params must be an array`)
        }

        const inputs: ParamInput[] = []

        for (const param of params) {
            const input = inputOf(param, file)
            if (!input.ok) return fail(`Could not declare ${def.describeMethod(name)}: ${input.reason}`)

            inputs.push(input.value)
        }

        const added = def.addMethod(name, inputs, new Body(code, file))
        if (!added.ok) return added
    }

    return ok(def)
}

/**
 * Creates a param input from the data in a class file, turning its default into code.
 */
function inputOf(param: string | IParamData, file?: string): Result<ParamInput> {
    if (typeof param === "string") return ok(param)

    const { default: value, ...data } = param ?? {}
    if (value === undefined) return ok(data)

    return isDefault(value)
        ? ok({ ...data, default: Body.of(value, file) })
        : fail(`Param "${data.name}" can only default to strings, numbers, booleans, null, arrays and objects`)
}

/**
 * Checks if a value is a string, number, boolean, null or an array or plain object of them.
 */
function isDefault(value: unknown, parents: object[] = []): value is FieldDefault {
    if (value === null || ["string", "number", "boolean"].includes(typeof value)) return true
    if (typeof value !== "object" || parents.includes(value)) return false

    const proto = Object.getPrototypeOf(value)
    if (!Array.isArray(value) && proto !== Object.prototype && proto !== null) return false

    return Object.values(value).every((item) => isDefault(item, [...parents, value]))
}
