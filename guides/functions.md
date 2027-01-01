# Functions

For examples, see [Usage](../README.md#usage) in the README.

Optional arguments are marked with `?`. Arguments that start with `...` accept any number of values.

1. [Declaring Classes](#declaring-classes)
2. [Using Instances](#using-instances)
3. [Static Members](#static-members)
4. [Inspecting Classes](#inspecting-classes)

## Declaring Classes

Except for `$class`, these functions work only inside a class body.

| Function | Description |
|---|---|
| `$class[name;body]` | Declares or replaces a class. |
| `$extends[parent]` | Sets the parent class. |
| `$field[name;default?]` | Declares a field. |
| `$constructor[code;...params]` | Declares the code that `$new` runs. |
| `$method[name;code;...params]` | Declares a method. |
| `$param[name;type?;required?;rest?;enum?;default?]` | Declares a [typed parameter](../README.md#typed-parameters) of a method or constructor. |

## Using Instances

| Function | Returns | Description |
|---|---|---|
| `$new[variable;class;...args]` | Nothing | Creates an instance in a variable. |
| `$callMethod[variable;method;...args]` | Method result | Calls a method. |
| `$super[method;...args]` | Method result | Calls the parent's version of a method. Works only inside a method or constructor. |
| `$getField[variable;field;...keys]` | Value | Reads a field or a value inside it. |
| `$setField[variable;field;...keys;value]` | Nothing | Changes a field or a value inside it. |
| `$hasField[variable;field]` | Boolean | Checks whether `$getField` can read the field. |
| `$hasMethod[variable;method]` | Boolean | Checks whether `$callMethod` can call the method. |
| `$instanceFields[variable]` | JSON object | Returns the fields without `__class`. Outside the class, returns only public fields. |
| `$className[variable]` | String | Returns the class name. |
| `$instanceOf[variable;class]` | Boolean | Checks whether the variable holds an instance of the class or its children. |
| `$isInstance[variable]` | Boolean | Checks whether the variable holds an instance of any class. |

## Static Members

| Function | Returns | Description |
|---|---|---|
| `$getStatic[class;field]` | Value | Reads a static field. |
| `$setStatic[class;field;value]` | Nothing | Changes a static field. |
| `$callStatic[class;method;...args]` | Method result | Calls a static method. |

## Inspecting Classes

| Function | Returns | Description |
|---|---|---|
| `$classExists[class]` | Boolean | Checks whether the class is declared. |
| `$classInfo[class;property?]` | Value or JSON | Returns a [property](#class-properties) of the class, or a JSON object with all of them. |
| `$classParent[class]` | String | Returns the parent class name, or nothing if there is no parent. |
| `$classFields[class]` | JSON array | Lists public non-static fields, including inherited ones. |
| `$classMethods[class]` | JSON array | Lists public non-static methods, including inherited ones. |
| `$deleteClass[class]` | Boolean | Deletes the class and returns whether it existed. A class with children cannot be deleted. |
| `$reloadClasses` | Nothing | Loads the [class files](../README.md#reloading) again. |

### Class Properties

| Property | Returns | Description |
|---|---|---|
| `name` | String | The class name. |
| `parent` | String | The parent class name, or nothing if there is no parent. |
| `children` | JSON array | The classes that extend it directly. |
| `fields` | JSON array | Public fields, as in `$classFields`. |
| `methods` | JSON array | Public methods, as in `$classMethods`. |
| `staticFields` | JSON array | Public static fields, including inherited ones. |
| `staticMethods` | JSON array | Public static methods, including inherited ones. |
