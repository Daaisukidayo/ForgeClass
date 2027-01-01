import { ArgType, NativeFunction } from "@tryforge/forgescript";
import { ClassProperty } from "../../properties/class";
declare const _default: NativeFunction<[{
    name: string;
    description: string;
    rest: false;
    required: true;
    type: ArgType.String;
}, {
    name: string;
    description: string;
    rest: false;
    type: ArgType.Enum;
    enum: typeof ClassProperty;
    check: (property: ClassProperty) => boolean;
}], true>;
export default _default;
//# sourceMappingURL=classInfo.d.ts.map