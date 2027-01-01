import type { RecursiveArray } from "@tryforge/forgescript";
import { ClassDefinition, CustomClass, IField, IInstance, IMethod } from "../structures";
import { Result } from "../functions/result";
import { IClassData } from "../types";
/**
 * The input accepted by `add()`.
 */
export type ClassInput = IClassData | CustomClass;
/**
 * The location of a member in the inheritance chain.
 */
export interface IFound {
    /** The nearest class that declares the member. */
    owner: ClassDefinition;
    /** The topmost class that declares the member, or the owner if the member is static. */
    origin: ClassDefinition;
}
/**
 * A method found in the inheritance chain.
 */
export interface IFoundMethod extends IMethod, IFound {
    name: string;
}
/**
 * A field found in the inheritance chain.
 */
export interface IFoundField extends IField, IFound {
}
/**
 * A field default to run, with the class that declares it.
 */
export interface IDefault extends IField {
    name: string;
    owner: ClassDefinition;
}
/**
 * The manager of the classes, available as `client.classes`.
 * Spaces and line breaks around class names are ignored.
 */
export declare class ClassManager {
    private readonly classes;
    private readonly hidden;
    /** The full paths of the folders loaded by `load()`. */
    private readonly folders;
    /** The classes loaded from these folders. */
    private loaded;
    /**
     * @internal Returns the hidden field values of an instance by their `slotOf` keys.
     * @param instance The instance to pull values from.
     */
    hiddenOf(instance: IInstance): Map<string, unknown>;
    /**
     * Returns a class or null if it is not declared.
     * @param name The name of the class.
     */
    get(name: string): ClassDefinition | null;
    /**
     * Checks if a class is declared.
     * @param name The name of the class.
     */
    has(name: string): boolean;
    /**
     * Returns the names of all classes.
     */
    get names(): string[];
    /**
     * Deletes all classes and forgets the loaded folders, so `reload()` no longer loads them.
     */
    clear(): void;
    /**
     * Adds or replaces classes in any order. If any class is invalid, none of them are added.
     * @param defs The classes to define.
     * @returns An error if a name is missing or repeated, a parent is unknown, classes extend each other in a circle
     * or a class cannot redeclare an inherited member.
     */
    define(...defs: ClassDefinition[]): Result<void>;
    /**
     * Restores the classes from before a failed change.
     */
    private restore;
    /**
     * Adds or replaces classes. If any class is invalid, throws an error and adds none of them.
     * @param options The classes to add, as plain objects or `CustomClass` instances.
     */
    add(...options: RecursiveArray<ClassInput>[]): void;
    /**
     * Resolves a plain object to a `CustomClass` and returns an existing one as it is.
     * @param option The class to resolve.
     */
    resolve(option: ClassInput): CustomClass;
    /**
     * Loads the classes exported by the `.js` files in a folder and its subfolders.
     * If any class is invalid, throws an error and adds none of them.
     * @param dir The path of the folder, relative to the working directory.
     */
    load(dir: string): void;
    /**
     * Creates the classes exported by the files in a folder without adding them. Throws on the first invalid class.
     */
    private read;
    /**
     * Reloads the class files from all folders loaded by `load()` and the JSON files they require from there.
     * Classes removed from the files are deleted. Classes declared in other ways are kept.
     * Throws an error and keeps the previous classes if any class is invalid or extends a deleted one.
     * ES modules are not reloaded because Node.js does not read them again.
     */
    reload(): void;
    /**
     * Deletes a class.
     * @param name The name of the class.
     * @returns Whether the class existed or an error if other classes extend it.
     */
    delete(name: string): Result<boolean>;
    /**
     * Returns the names of the classes that directly extend a class.
     * @param name The name of the parent class.
     */
    childrenOf(name: string): string[];
    /**
     * Returns a class followed by its parents, nearest first. Stops at a parent that is not declared.
     * @param def The class to start from.
     */
    chainOf(def: ClassDefinition): ClassDefinition[];
    /**
     * Finds an instance method or the constructor, including inherited ones. Hidden methods are not included.
     * @param def The class to search.
     * @param name The name of the method.
     */
    findMethod(def: ClassDefinition, name: string): IFoundMethod | null;
    /**
     * Finds a static method, including inherited ones.
     * @param def The class to search.
     * @param name The name of the method.
     */
    staticMethodOf(def: ClassDefinition, name: string): IFoundMethod | null;
    /**
     * Finds an instance field, including inherited ones. Hidden fields are not included.
     * @param def The class to search.
     * @param name The name of the field.
     */
    fieldOf(def: ClassDefinition, name: string): IFoundField | null;
    /**
     * Finds a static field, including inherited ones.
     * @param def The class to search.
     * @param name The name of the field.
     */
    staticFieldOf(def: ClassDefinition, name: string): IFoundField | null;
    /**
     * Returns the names of the public instance fields in the order of `fieldsOf`, including inherited ones.
     * @param def The class to read.
     */
    fieldNamesOf(def: ClassDefinition): string[];
    /**
     * Returns the names of the public instance methods without the constructor, including inherited ones.
     * @param def The class to read.
     */
    methodNamesOf(def: ClassDefinition): string[];
    /**
     * Returns the names of the public static fields, including inherited ones.
     * @param def The class to read.
     */
    staticFieldNamesOf(def: ClassDefinition): string[];
    /**
     * Returns the names of the public static methods, including inherited ones.
     * @param def The class to read.
     */
    staticMethodNamesOf(def: ClassDefinition): string[];
    /**
     * Returns the names of public members, starting with those of the class itself.
     */
    private publicNamesOf;
    /**
     * Returns the instance fields with the classes that declare them. Fields of the parents come first.
     * A redeclared field keeps the position it has in the parent.
     * @param def The class to read.
     */
    fieldsOf(def: ClassDefinition): Map<string, IFoundField>;
    /**
     * Returns the defaults that `$new` runs, in the order of `fieldsOf`.
     * Hidden fields are placed where their class declares them.
     * @param def The class to read.
     */
    defaultsOf(def: ClassDefinition): IDefault[];
    /**
     * Checks if a class or any of its parents declares an instance field.
     * @param def The class to search.
     * @param field The name of the field.
     */
    declares(def: ClassDefinition, field: string): boolean;
    /**
     * Finds a member in the nearest class of the chain that declares it.
     */
    private memberOf;
    /**
     * Finds a static member. A child that declares it again gets a separate member instead of overriding it.
     */
    private staticMemberOf;
    /**
     * Checks if a class is the given one or extends it.
     * @param def The class to check.
     * @param ancestor The name of the class to look for.
     */
    isA(def: ClassDefinition, ancestor: string): boolean;
    /**
     * Checks that all parents are declared and do not extend each other in a circle.
     */
    private checkParents;
    /**
     * Checks that a class does not redeclare a private member of a parent or reduce the access of an inherited one.
     */
    private checkMembers;
}
//# sourceMappingURL=ClassManager.d.ts.map