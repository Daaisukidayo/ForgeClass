# ForgeClass

A [ForgeScript](https://www.npmjs.com/package/@tryforge/forgescript) extension that adds classes with inheritance, private members and typed parameters, shared by all commands of your bot.

<a href="https://github.com/Daaisukidayo/ForgeClass/"><img src="https://img.shields.io/github/package-json/v/Daaisukidayo/ForgeClass/main?label=forge.class&color=5c16d4" alt="forge.class"></a>
<a href="https://github.com/tryforge/ForgeScript/"><img src="https://img.shields.io/github/package-json/v/tryforge/ForgeScript/main?label=@tryforge/forgescript&color=5c16d4" alt="@tryforge/forgescript"></a>
<a href="https://discord.gg/yFW5Ju6JP8"><img src="https://img.shields.io/discord/997899472610795580?logo=discord" alt="Discord"></a>

---

## Features

- Declare classes inside commands or load them from files.
- Extend classes and call parent methods with `$super`.
- Restrict access with `private`, `protected`, `readonly` and `#` names.
- Convert and check method arguments with typed parameters.
- Save instances as JSON and restore them in other commands.

---

## Contents

1. [Installation](#installation)
2. [Setup](#setup)
3. [Usage](#usage)
   1. [Instances](#instances)
   2. [Fields](#fields)
   3. [Methods](#methods)
   4. [Typed Parameters](#typed-parameters)
   5. [Inheritance](#inheritance)
   6. [Modifiers](#modifiers)
   7. [Private Names](#private-names)
   8. [Saving Instances](#saving-instances)
4. [Class Files](#class-files)
   1. [Reloading](#reloading)
5. [Functions](#functions)
6. [Contributing](#contributing)
7. [License](#license)

---

## Installation

ForgeClass requires **Node.js 22.12** or later and **ForgeScript 2.7.0** or a later 2.x release.

| Release | Command |
|---|---|
| Stable | `npm i forge.class` |
| Development | `npm i github:Daaisukidayo/ForgeClass#dev` |

Development builds may include breaking changes.

## Setup

Register ForgeClass in your client's `extensions` array.

```js
const { ForgeClient } = require("@tryforge/forgescript")
const { ForgeClass } = require("forge.class")

const client = new ForgeClient({
    intents: ["Guilds", "GuildMessages", "MessageContent"],
    events: ["messageCreate"],
    prefixes: ["!"],
    extensions: [new ForgeClass()]
})

client.commands.add({
    name: "fight",
    type: "messageCreate",
    code: `
        $class[Player;
            $field[name]
            $field[hp;100]
            $constructor[$setField[this;name;$env[name]];name]
            $method[damage;
                $setField[this;hp;$math[$getField[this;hp]-$env[amount]]]
                $return[$getField[this;hp]]
            ;amount]
        ]

        $new[hero;Player;$username]
        $getField[hero;name] has $callMethod[hero;damage;30] HP left.
    `
})

client.login("YourToken")
```

Send `!fight` to get a reply such as `Steve has 70 HP left.`

## Usage

Once `$class` has run, any command can use the class. Running `$class` again with the same name replaces it. To declare classes at startup, use [class files](#class-files).

The following examples use the `Player` class from the [setup example](#setup).

### Instances

`$new` creates an instance in a variable and passes the remaining arguments to the constructor.

```js
$new[hero;Player;Steve]
$callMethod[hero;damage;30]     // 70
$getField[hero;name]            // Steve
$instanceOf[hero;Player]        // true
```

An instance is a JSON object. It lasts until the command ends unless you [save it](#saving-instances).

### Fields

A default is code that runs for each new instance. A field without a default starts empty. `$setField` accepts only declared fields.

```js
$class[Bag;
    $field[items;[\]]
    $field[stats;{"opened":0}]
]

$new[bag;Bag]
$setField[bag;stats;opened;1]
$getField[bag;stats;opened]                                // 1
$setField[bag;items;$getField[bag;items;length];sword]
$getField[bag;items]                                       // ["sword"]
```

Add keys after the field name to reach a value inside its JSON, as in `$env`. To add an item to an array, use its length as the key.

### Methods

Inside a method, `this` is the instance and `$env` reads the arguments.

```js
$method[heal;$setField[this;hp;$math[$getField[this;hp]+$env[amount]]];amount]
$method[rest;$callMethod[this;heal;10]]
```

- **Arguments.** Every parameter needs an argument unless it is [optional](#typed-parameters).
- **Variables.** A method can read the caller's variables. Variables it creates or replaces are not visible to the caller.
- **Time zone.** A zone set with `$timezone` does not apply inside methods.

### Typed Parameters

Plain parameters receive arguments as text. Use `$param` to convert and check an argument the way ForgeScript does for its own functions.

```js
$method[give;
    $return[$env[target;username] gets $arrayJoin[items;, ]]
;$param[target;User];$param[items;String;false;true]]

$callMethod[hero;give;$authorID;sword;shield]     // Steve gets sword, shield
```

| Argument | Default | Description |
|---|---|---|
| `name` | | Name to read with `$env`. |
| `type` | `String` | `Instance` or a ForgeScript argument type, such as `Number`, `Boolean`, `Time`, `User` or `Json`. |
| `required` | `true` | Whether the argument must be given. Required parameters cannot follow optional ones. |
| `rest` | `false` | Collects the remaining arguments into an array. Only the last parameter can use it. |
| `enum` | none | Name of the variable that holds the values of an `Enum`. |
| `default` | none | Code to run when the argument is omitted or empty. Makes the parameter optional. |

For example, `$param[amount;Number;;;;10]` uses 10 when `amount` is omitted or empty.

Use `Enum` to accept only certain values. Put them in a variable before `$class`, as an array (`$arrayLoad`) or an object (`$jsonLoad`). With an object, the caller passes a key and the method receives its value.

```js
$jsonLoad[sides;{"buy":1,"sell":-1}]

$class[Shop;
    $method[trade;$return[$env[side]];$param[side;Enum;;;sides;buy]]
]

$new[shop;Shop]
$callMethod[shop;trade;sell]     // -1
$callMethod[shop;trade]          // 1
$callMethod[shop;trade;hold]     // error
```

Use `Instance` to pass another instance by its variable name, such as `orc` in this example. The method receives the same object, so changes made by the method remain after the call.

```js
$method[attack;$callMethod[target;damage;10];$param[target;Instance]]

$callMethod[hero;attack;orc]
```

### Inheritance

A class that uses `$extends` inherits the fields, methods and constructor of its parent. Declare the parent first.

```js
$class[Mage;
    $extends[Player]
    $field[mana;50]
    $method[damage;$return[$super[damage;$math[$env[amount]/2]]];amount]
]

$new[mage;Mage;Merlin]
$callMethod[mage;damage;30]     // 85
$instanceOf[mage;Player]        // true
```

- `$super` calls the parent's version of a method on the same instance.
- A class with its own constructor does not run the parent's automatically. Call `$super[constructor;...args]` inside the constructor.

### Modifiers

Write modifiers before the name of a field or method.

```js
$class[Account;
    $field[static count;0]
    $field[readonly owner;$authorID]
    $field[private balance;0]
    $constructor[$setStatic[Account;count;$math[$getStatic[Account;count]+1]]]
    $method[deposit;
        $setField[this;balance;$math[$getField[this;balance]+$env[amount]]]
        $return[$getField[this;balance]]
    ;$param[amount;Number]]
]

$new[account;Account]
$callMethod[account;deposit;50]     // 50
$getStatic[Account;count]           // 1
$getField[account;balance]          // error
```

| Modifier | Description |
|---|---|
| `public` | Accessible everywhere. This is the default. |
| `protected` | Accessible only from the methods of the class and its children. |
| `private` | Accessible only from the methods of the class. |
| `readonly` | The field can be set only by its default or while the constructor runs. |
| `static` | The member belongs to the class instead of an instance. Static methods have no `this`. |

- Static values last until the bot restarts or the class is declared again. A `$class` inside a command resets them on every run, so use [class files](#class-files) for such classes.
- A child class shares its parent's static fields unless it declares its own.

> [!WARNING]
> `private`, `protected` and `readonly` apply only to ForgeClass functions. `$env` can still read these fields and `$jsonSet` can change them. So can `$getField` and `$setField` if the instance is stored in a field of another one, e.g. `$getField[team;member;rank]`. Use a [private name](#private-names) to hide a value.

### Private Names

Start a name with `#` to hide a member from everything except the methods of its own class. Child classes cannot use it.

```js
$class[Wallet;
    $field[#pin;1234]
    $method[#check;$if[$env[pin]==$getField[this;#pin];true;false];pin]
    $method[unlock;$callMethod[this;#check;$env[pin]];pin]
]

$new[wallet;Wallet]
$callMethod[wallet;unlock;1234]     // true
$getField[wallet;#pin]              // error
```

### Saving Instances

`$env[hero]` returns the instance as JSON. Store this text, then restore the instance in another command with `$jsonLoad`.

```js
$jsonLoad[hero;{"__class":"Player","name":"Steve","hp":70}]
$callMethod[hero;damage;10]     // 60
```

The class must be declared before you use the restored instance. Fields added to the class after saving get their defaults on first use.

> [!WARNING]
> `#` fields are not part of the JSON. Reading one after `$jsonLoad` causes an error until a method of the class sets it again.

## Class Files

Class files declare classes for the whole bot at startup. Load their folder before logging in.

```js
client.classes.load("./classes")
```

A file exports one class or an array of classes. This file declares the `Player` class from the [setup example](#setup).

```js
module.exports = {
    name: "Player",
    fields: { name: "", hp: 100 },
    methods: {
        constructor: {
            params: ["name"],
            code: "$setField[this;name;$env[name]]"
        },
        damage: {
            params: [{ name: "amount", type: "Number" }],
            code: `
                $setField[this;hp;$math[$getField[this;hp]-$env[amount]]]
                $return[$getField[this;hp]]
            `
        }
    }
}
```

| Key | Description |
|---|---|
| `name` | Class name. |
| `extends` | Parent class name. Parents and children can be loaded in any order. |
| `fields` | Defaults by field name. |
| `methods` | Code by method name, or an object with `params` and `code`. The `constructor` key declares the constructor. |

- **Modifiers.** Write them in the key, e.g. `"private balance": 0`.
- **Defaults.** Every string in a default is ForgeScript code, even inside an array or object. For example, `{ best: 0, by: "$authorID" }` runs `$authorID` for each new instance.
- **Parameters.** An item in `params` is a name or an object with `name`, `type`, `required`, `rest`, `enum` and `default`. The type is a name such as `"Number"` or a `ParamType` value. Here `enum` is the array or object itself, e.g. `["buy", "sell"]`.
- **Editor hints.** Export `new CustomClass({ ... })` instead of a plain object to get type hints. Import `CustomClass` and `ParamType` from `forge.class`.
- **Errors.** Syntax errors in a method appear only when it runs.

To declare classes without a folder, pass the same objects to `client.classes.add()`.

### Reloading

Use `$reloadClasses` to load the same folders again after editing their files. In JavaScript, call `client.classes.reload()`.

- Static fields of the loaded classes return to their defaults.
- If any class is invalid, the previous classes stay and the error appears in the console.
- Changes in ES modules require a restart.

## Functions

The [functions guide](guides/functions.md) lists every function with its arguments and return value.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to report a bug or open a pull request.

## License

ForgeClass is licensed under [LGPL-3.0-or-later](LICENSE).
