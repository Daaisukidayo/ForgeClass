import { defineProperties } from "@tryforge/forgescript"
import type { ClassManager } from "../managers"
import type { ClassDefinition } from "../structures"

/**
 * The properties available through `$classInfo`.
 */
export enum ClassProperty {
    name = "name",
    parent = "parent",
    children = "children",
    fields = "fields",
    methods = "methods",
    staticFields = "staticFields",
    staticMethods = "staticMethods",
}

/**
 * A class with the manager used to find its parents and children.
 */
export interface IClassSource {
    classes: ClassManager
    def: ClassDefinition
}

/**
 * The readers of the class properties. Only public members are returned, including inherited ones.
 */
export const ClassProperties: Record<ClassProperty, (source: IClassSource) => unknown> = defineProperties<
    typeof ClassProperty,
    IClassSource
>({
    name: (x) => x?.def.name,
    parent: (x) => x?.def.parent,
    // Properties allows only primitive results, while $classInfo serializes the arrays itself
    children: (x) => x?.classes.childrenOf(x.def.name) as never,
    fields: (x) => x?.classes.fieldNamesOf(x.def) as never,
    methods: (x) => x?.classes.methodNamesOf(x.def) as never,
    staticFields: (x) => x?.classes.staticFieldNamesOf(x.def) as never,
    staticMethods: (x) => x?.classes.staticMethodNamesOf(x.def) as never,
})

/**
 * Returns all properties of a class by name.
 * @param source The class with its manager.
 */
export const readProperties = (source: IClassSource) =>
    Object.fromEntries(Object.entries(ClassProperties).map(([property, read]) => [property, read(source)]))
