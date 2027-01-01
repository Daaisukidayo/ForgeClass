import { IClassData } from "../types";
/**
 * The description of a class for class files and `client.classes.add()`, similar to `ForgeFunction` for functions.
 */
export declare class CustomClass {
    readonly data: IClassData;
    /**
     * Creates a new custom class.
     * @param data The data of the class.
     */
    constructor(data: IClassData);
}
export { 
/**
 * The previous name of `CustomClass`.
 * @deprecated Use {@link CustomClass} instead.
 */
CustomClass as ForgeClassBuilder, };
//# sourceMappingURL=CustomClass.d.ts.map