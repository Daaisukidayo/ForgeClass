"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const promises_1 = require("node:timers/promises");
const harness_1 = require("./support/harness");
const PLAYER = "$class[Player;" +
    "$field[name]" +
    "$field[hp;100]" +
    "$constructor[$setField[this;name;$env[name]];name]" +
    "$method[damage;$setField[this;hp;$math[$getField[this;hp]-$env[amount]]]$return[$getField[this;hp]];amount]" +
    "$method[greet;Hi, $getField[this;name]!]" +
    "$method[twice;$callMethod[this;greet] $callMethod[this;greet]]" +
    "]";
(0, node_test_1.beforeEach)(async () => {
    harness_1.bot.ext.classes.clear();
    await (0, harness_1.output)(PLAYER);
});
(0, node_test_1.describe)("$new", () => {
    (0, node_test_1.it)("puts a plain object in the variable, with the class name in __class", async () => {
        const env = {};
        await (0, harness_1.output)("$new[p;Player;Steve]", env);
        strict_1.default.deepEqual(env.p, { __class: "Player", name: "Steve", hp: 100 });
    });
    (0, node_test_1.it)("runs the defaults for every instance, so they share nothing", async () => {
        const env = {};
        await (0, harness_1.output)(String.raw `$class[Bag;$field[items;[\]]]$new[a;Bag]$new[b;Bag]`, env);
        const [a, b] = [env.a, env.b];
        strict_1.default.deepEqual(a.items, []);
        strict_1.default.notEqual(a.items, b.items);
    });
    (0, node_test_1.it)("lets a default read the fields declared before it", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$class[C;$field[a;2]$field[b;$math[$getField[this;a]*3]]]$new[c;C]$getField[c;b]"), "6");
    });
    (0, node_test_1.it)("checks the constructor's arguments", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player]"), /Calling the constructor of class "Player" requires 1 argument, received 0/);
        strict_1.default.match(await (0, harness_1.failure)("$class[Plain;$field[x]]$new[p;Plain;1]"), /Class "Plain" has no constructor and takes no arguments, received 1/);
    });
    (0, node_test_1.it)("refuses a class that isn't defined", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Nope]"), /Unknown.*class.*with name.*Nope/);
    });
    (0, node_test_1.it)("refuses variable names that are empty, lead to the prototype or hide this", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[;Player;x]"), /Function.*\$new.*is missing argument.*variable/);
        strict_1.default.match(await (0, harness_1.failure)("$new[__proto__;Player;x]"), /leads to the prototype/);
        strict_1.default.match(await (0, harness_1.failure)("$new[this;Player;x]"), /Cannot use "this" as a variable name/);
    });
});
(0, node_test_1.describe)("$callMethod", () => {
    (0, node_test_1.it)("changes fields of the instance and returns what $return gives", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[p;Player;Steve]$callMethod[p;damage;30]|$getField[p;hp]"), "70|70");
    });
    (0, node_test_1.it)("returns what the method outputs when it doesn't $return", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[p;Player;Steve]$callMethod[p;greet]"), "Hi, Steve!");
    });
    (0, node_test_1.it)("lets a method call others on this", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[p;Player;Steve]$callMethod[p;twice]"), "Hi, Steve! Hi, Steve!");
    });
    (0, node_test_1.it)("keeps the arguments and the $let of a method out of the caller", async () => {
        await (0, harness_1.output)("$class[T;$method[m;$let[x;inner]$get[x];a]]");
        strict_1.default.equal(await (0, harness_1.output)("$let[x;outer]$new[t;T]$callMethod[t;m;1]|$get[x]|$env[a]"), "inner|outer|");
    });
    (0, node_test_1.it)("checks the number of arguments", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$callMethod[p;damage]"), /Calling method "Player\.damage" requires 1 argument, received 0/);
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$callMethod[p;greet;x]"), /Calling method "Player\.greet" requires 0 arguments, received 1/);
    });
    (0, node_test_1.it)("refuses a method the class doesn't have, and the constructor", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$callMethod[p;fly]"), /Class "Player" has no method "fly"/);
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$callMethod[p;constructor;x]"), /The constructor can only be called with \$new, or with \$super in the constructor of a child class/);
    });
    (0, node_test_1.it)("refuses a variable without an instance, or whose class is gone", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$callMethod[nope;greet]"), /Variable "nope" does not hold a class instance/);
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$deleteClass[Player]$callMethod[p;greet]"), /Variable "p" holds an instance of unknown class "Player"/);
    });
    (0, node_test_1.it)("hands an error inside the method on", async () => {
        await (0, harness_1.output)("$class[Bad;$method[run;$getField[this;nope]]]");
        strict_1.default.match(await (0, harness_1.failure)("$new[b;Bad]$callMethod[b;run]"), /Class "Bad" has no field "nope"/);
    });
});
(0, node_test_1.describe)("fields", () => {
    (0, node_test_1.it)("stores numbers as numbers and keeps IDs exact", async () => {
        const env = {};
        await (0, harness_1.output)("$class[U;$field[id]$field[n]]$new[u;U]$setField[u;id;123456789012345678901]$setField[u;n;5]", env);
        strict_1.default.deepEqual(env.u, { __class: "U", id: "123456789012345678901", n: 5 });
        strict_1.default.equal(await (0, harness_1.output)("$new[u;U]$setField[u;id;123456789012345678901]$getField[u;id]"), "123456789012345678901");
    });
    (0, node_test_1.it)("stores JSON as JSON", async () => {
        const env = {};
        await (0, harness_1.output)(String.raw `$class[J;$field[tags]]$new[j;J]$setField[j;tags;["a","b"\]]`, env);
        strict_1.default.deepEqual(env.j.tags, ["a", "b"]);
    });
    (0, node_test_1.it)("keeps quoted text as it is", async () => {
        for (const text of ['"a" and "b"', '"hello"', '"5"', '"']) {
            strict_1.default.equal(await (0, harness_1.output)(`$new[p;Player;Steve]$setField[p;name;${text}]$getField[p;name]`), text);
        }
    });
    (0, node_test_1.it)("refuses fields the class doesn't declare", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$setField[p;hpp;1]"), /Class "Player" has no field "hpp"/);
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$getField[p;hpp]"), /Class "Player" has no field "hpp"/);
        strict_1.default.equal(await (0, harness_1.output)("$new[p;Player;Steve]$hasField[p;hp]|$hasField[p;hpp]"), "true|false");
    });
    (0, node_test_1.it)("says whether $callMethod can call a method", async () => {
        await (0, harness_1.output)("$class[Hero;$extends[Player]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[h;Hero;Ann]$hasMethod[h;greet]|$hasMethod[h;fly]|$hasMethod[h;constructor]"), "true|false|false");
    });
    (0, node_test_1.it)("won't change __class", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Player;Steve]$setField[p;__class;Other]"), /Cannot change field "__class"/);
    });
    (0, node_test_1.it)("lists the fields of an instance without its class name", async () => {
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[p;Player;Steve]$instanceFields[p]"), { name: "Steve", hp: 100 });
    });
    (0, node_test_1.it)("lists a bigint field as a string", async () => {
        const env = { p: { __class: "Player", name: "Steve", hp: 10n } };
        strict_1.default.deepEqual(await (0, harness_1.json)("$instanceFields[p]", env), { name: "Steve", hp: "10" });
    });
    (0, node_test_1.it)("comes back as an instance from its JSON", async () => {
        const saved = await (0, harness_1.output)("$new[p;Player;Steve]$setField[p;hp;70]$env[p]");
        strict_1.default.equal(await (0, harness_1.output)(`$jsonLoad[q;${saved}]$callMethod[q;greet] $getField[q;hp]`), "Hi, Steve! 70");
    });
    (0, node_test_1.it)("gives an instance the fields its class got after it was saved", async () => {
        await (0, harness_1.output)("$class[Mage;$field[hp;100]$field[base;20]$field[mana;$math[$getField[this;base]*2+$getField[this;hp]]]" +
            "$method[cast;$setField[this;mana;$math[$getField[this;mana]-10]]$return[$getField[this;mana]]]]");
        const load = `$jsonLoad[m;{"__class":"Mage","hp":7}]`;
        strict_1.default.equal(await (0, harness_1.output)(`${load}$callMethod[m;cast]`), "37");
        strict_1.default.deepEqual(await (0, harness_1.json)(`${load}$instanceFields[m]`), { hp: 7, base: 20, mana: 47 });
    });
    (0, node_test_1.it)("runs the defaults of missing fields like $new does", async () => {
        await (0, harness_1.output)("$class[E;$field[a;$let[n;2]$getField[this;b]|$setField[this;b;9]$getField[this;b]]$field[b;$get[n]]" +
            "$field[c;$getField[this;a] $getField[this;b]]]");
        for (const create of ["$new[e;E]", `$jsonLoad[e;{"__class":"E"}]`]) {
            strict_1.default.deepEqual(await (0, harness_1.json)(`${create}$instanceFields[e]`), { a: "|9", b: 2, c: "|9 2" }, create);
        }
    });
    for (const [what, code, reason] of [
        ["failed", "$getField[none;x]", /Variable "none" does not hold a class instance/],
        ["threw", "$repeat[x;-1]", /Invalid count value: -1/],
    ]) {
        (0, node_test_1.it)(`runs the default of a missing field again when it ${what}`, async () => {
            await (0, harness_1.output)(`$class[N;$field[a]$field[b;$setField[this;b;half]${code}]$field[c]]`);
            const env = { n: { __class: "N", a: 1 } };
            for (let i = 0; i < 2; i++) {
                strict_1.default.match(await (0, harness_1.failure)("$getField[n;b]", env), reason);
                strict_1.default.deepEqual(env.n, { __class: "N", a: 1 });
            }
        });
    }
    for (const [whose, init] of [
        ["its own", "$async[$wait[5]$setField[l;x;late]]"],
        ["another instance's", "$getField[o;y]"],
    ]) {
        (0, node_test_1.it)(`lets $async in ${whose} default set a missing field after its default failed`, async () => {
            await (0, harness_1.output)(`$class[Late;$field[x;${init}$getField[none;x]]]` +
                "$class[Other;$field[y;$async[$wait[5]$setField[l;x;late]]]]");
            const env = { l: { __class: "Late" }, o: { __class: "Other" } };
            await (0, harness_1.failure)("$getField[l;x]", env);
            await (0, promises_1.setTimeout)(40);
            strict_1.default.equal(await (0, harness_1.output)("$getField[l;x]", env), "late");
        });
    }
    (0, node_test_1.it)("doesn't run the defaults of two instances in a circle", async () => {
        await (0, harness_1.output)("$class[Left;$field[x;<$getField[r;y]>]]$class[Right;$field[y;($getField[l;x])]]");
        const env = { l: { __class: "Left" }, r: { __class: "Right" } };
        strict_1.default.equal(await (0, harness_1.output)("$getField[l;x] $getField[r;y]", env), "<()> ()");
    });
    (0, node_test_1.it)("gives a missing field its default when it is read again before the default is done", async () => {
        await (0, harness_1.output)("$class[Slow;$field[x;$wait[20]done]]");
        strict_1.default.equal(await (0, harness_1.output)(`$jsonLoad[s;{"__class":"Slow"}]$async[$let[first;$getField[s;x]]]$getField[s;x]$wait[20]|$get[first]`), "done|done");
    });
    (0, node_test_1.it)("keeps a missing field out of the default of a second read once the first is done", async () => {
        await (0, harness_1.output)("$class[Slow;$field[x;$wait[20]$setField[this;x;half]done]]");
        strict_1.default.equal(await (0, harness_1.output)(`$jsonLoad[s;{"__class":"Slow"}]$async[$getField[s;x]]$wait[10]$getField[s;x]|$getField[s;x]`), "done|done");
    });
    (0, node_test_1.it)("keeps what a missing field is set to while its default runs", async () => {
        await (0, harness_1.output)("$class[Slow;$field[x;$wait[20]$setField[this;x;half]done]]");
        strict_1.default.equal(await (0, harness_1.output)(`$jsonLoad[s;{"__class":"Slow"}]$async[$getField[s;x]]$setField[s;x;mine]$wait[40]$getField[s;x]`), "mine");
    });
});
(0, node_test_1.describe)("keys after a field", () => {
    (0, node_test_1.beforeEach)(() => (0, harness_1.output)(String.raw `$class[Bag;$field[stats;{"best":1,"top":{"day":2}}]$field[items;["bow"\]]$field[note;text]` +
        "$field[readonly fixed;{}]$field[private secret;{}]$field[#hidden;{}]" +
        "$method[keep;$setField[this;#hidden;$env[key];$env[value]]$return[$getField[this;#hidden;$env[key]]];key;value]]"));
    (0, node_test_1.it)("read inside it", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[b;Bag]$getField[b;stats;best]|$getField[b;stats;top;day]"), "1|2");
        strict_1.default.equal(await (0, harness_1.output)("$new[b;Bag]$getField[b;items;0]|$getField[b;items;length]"), "bow|1");
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[b;Bag]$getField[b;stats;top]"), { day: 2 });
    });
    (0, node_test_1.it)("give nothing when they lead nowhere", async () => {
        for (const keys of [
            "stats;worst",
            "stats;best;x",
            "items;7",
            "note;length",
            "stats;constructor",
            "stats;__proto__",
        ]) {
            strict_1.default.equal(await (0, harness_1.output)(`$new[b;Bag]<$getField[b;${keys}]>`), "<>", keys);
        }
    });
    (0, node_test_1.it)("set what's inside it, and leave the rest", async () => {
        const env = {};
        await (0, harness_1.output)('$new[b;Bag]$setField[b;stats;best;5]$setField[b;stats;top;week;{"a":1}]$setField[b;items;0;axe]', env);
        await (0, harness_1.output)("$setField[b;items;$getField[b;items;length];sword]", env);
        const { stats, items } = env.b;
        strict_1.default.deepEqual(stats, { best: 5, top: { day: 2, week: { a: 1 } } });
        strict_1.default.deepEqual(items, ["axe", "sword"]);
    });
    (0, node_test_1.it)("reach a # field too, and one the instance was saved without", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[b;Bag]$callMethod[b;keep;a;1]"), "1");
        strict_1.default.equal(await (0, harness_1.output)(`$jsonLoad[b;{"__class":"Bag"}]$setField[b;stats;best;9]$getField[b;stats]`), '{"best":9,"top":{"day":2}}');
    });
    for (const [keys, reason] of [
        ["note;x;1", /Field "Bag\.note" is not an object or an array/],
        ["stats;best;x;1", /Field "Bag\.stats\.best" is not an object or an array/],
        ["stats;gone;x;1", /Field "Bag\.stats\.gone" is not an object or an array/],
        ["items;2;1", /Key "2" is not a valid index of field "Bag\.items", which has a length of 1/],
        ["items;length;0", /Key "length" is not a valid index of field "Bag\.items"/],
        ["stats;__proto__;1", /Could not set a key of field "Bag\.stats": Cannot use "__proto__" as a key because it/],
        ["fixed;a;1", /Field "Bag\.fixed" is readonly/],
        ["secret;a;1", /Cannot access private member "Bag\.secret"/],
    ]) {
        (0, node_test_1.it)(`refuse $setField[b;${keys}]`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(`$new[b;Bag]$setField[b;${keys}]`), reason);
        });
    }
    (0, node_test_1.it)("aren't needed, but the value is", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[b;Bag]$setField[b;note]"), /value/);
    });
});
(0, node_test_1.describe)("inheritance", () => {
    (0, node_test_1.beforeEach)(async () => {
        await (0, harness_1.output)("$class[Animal;$field[name]$field[sound;...]" +
            "$constructor[$setField[this;name;$env[name]];name]" +
            "$method[speak;$getField[this;name] says $getField[this;sound]]]" +
            "$class[Dog;$extends[Animal]$field[sound;woof]$method[speak;$super[speak]!]]");
    });
    (0, node_test_1.it)("inherits fields, the constructor and methods, and overrides them", async () => {
        const env = {};
        strict_1.default.equal(await (0, harness_1.output)("$new[d;Dog;Rex]$callMethod[d;speak]", env), "Rex says woof!");
        strict_1.default.deepEqual(env.d, { __class: "Dog", name: "Rex", sound: "woof" });
    });
    (0, node_test_1.it)("calls the parent's constructor through $super", async () => {
        await (0, harness_1.output)("$class[Puppy;$extends[Dog]$field[age;0]" +
            "$constructor[$super[constructor;$env[name]]$setField[this;age;$env[age]];name;age]]");
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[p;Puppy;Bo;1]$instanceFields[p]"), { name: "Bo", sound: "woof", age: 1 });
    });
    (0, node_test_1.it)("lists inherited fields and methods once", async () => {
        strict_1.default.deepEqual(await (0, harness_1.json)("$classFields[Dog]"), ["name", "sound"]);
        strict_1.default.deepEqual(await (0, harness_1.json)("$classMethods[Dog]"), ["speak"]);
        strict_1.default.equal(await (0, harness_1.output)("$classParent[Dog]"), "Animal");
    });
    (0, node_test_1.it)("knows what an instance is", async () => {
        const code = "$new[d;Dog;Rex]$new[a;Animal;Tom]$instanceOf[d;Animal] $instanceOf[d;Dog] $instanceOf[a;Dog]";
        strict_1.default.equal(await (0, harness_1.output)(code), "true true false");
        strict_1.default.equal(await (0, harness_1.output)("$new[d;Dog;Rex]$className[d] $isInstance[d] $isInstance[nope]"), "Dog true false");
    });
    (0, node_test_1.it)("refuses $super outside a method, or without a parent", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$super[speak]"), /only be used inside a method/);
        await (0, harness_1.output)("$class[Solo;$method[m;$super[m]]]");
        strict_1.default.match(await (0, harness_1.failure)("$new[s;Solo]$callMethod[s;m]"), /Class "Solo" has no parent class/);
    });
    (0, node_test_1.it)("won't delete a class another one extends", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$deleteClass[Animal]"), /Cannot delete class "Animal" because it is extended by "Dog"/);
        strict_1.default.equal(await (0, harness_1.output)("$deleteClass[Dog]|$deleteClass[Dog]|$classExists[Dog]"), "true|false|false");
    });
});
(0, node_test_1.describe)("control flow out of a method", () => {
    (0, node_test_1.beforeEach)(async () => {
        await (0, harness_1.output)("$class[Shop;" +
            "$method[buy;$break]" +
            "$method[skip;$continue]" +
            "$method[inner;$loop[3;$break]done]" +
            "$method[check;$if[1==1;$return[yes]]no]" +
            "$method[halt;$stop]]");
    });
    (0, node_test_1.it)("turns a $break that left the method into an error, instead of breaking the caller's loop", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$new[s;Shop]$loop[2;$callMethod[s;buy]]"), /Cannot use \$break outside of a loop in method "Shop\.buy"/);
        strict_1.default.match(await (0, harness_1.failure)("$new[s;Shop]$callMethod[s;skip]"), /Cannot use \$continue outside of a loop in method "Shop\.skip"/);
    });
    (0, node_test_1.it)("leaves a $break to the loop inside the method", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[s;Shop]$callMethod[s;inner]"), "done");
    });
    (0, node_test_1.it)("returns from inside an $if", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[s;Shop]$callMethod[s;check]"), "yes");
    });
    (0, node_test_1.it)("stops the whole command on $stop", async () => {
        const run = await harness_1.bot.run("$new[s;Shop]before$callMethod[s;halt]after");
        strict_1.default.equal(run.output, null);
        strict_1.default.deepEqual(run.errors, []);
    });
});
//# sourceMappingURL=instance.test.js.map