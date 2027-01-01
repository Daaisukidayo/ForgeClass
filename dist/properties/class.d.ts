import type { ClassManager } from "../managers";
import type { ClassDefinition } from "../structures";
/**
 * The properties available through `$classInfo`.
 */
export declare enum ClassProperty {
    name = "name",
    parent = "parent",
    children = "children",
    fields = "fields",
    methods = "methods",
    staticFields = "staticFields",
    staticMethods = "staticMethods"
}
/**
 * A class with the manager used to find its parents and children.
 */
export interface IClassSource {
    classes: ClassManager;
    def: ClassDefinition;
}
/**
 * The readers of the class properties. Only public members are returned, including inherited ones.
 */
export declare const ClassProperties: Record<ClassProperty, (source: IClassSource) => unknown>;
/**
 * Returns all properties of a class by name.
 * @param source The class with its manager.
 */
export declare const readProperties: (source: IClassSource) => {
    [k: string]: unknown;
};
//# sourceMappingURL=class.d.ts.map