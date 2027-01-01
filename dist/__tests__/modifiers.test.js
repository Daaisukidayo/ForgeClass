"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const promises_1 = require("node:timers/promises");
const forgescript_1 = require("@tryforge/forgescript");
const declaration_1 = require("../functions/declaration");
const harness_1 = require("./support/harness");
(0, node_test_1.beforeEach)(() => harness_1.bot.ext.classes.clear());
(0, node_test_1.describe)("parseDeclaration", () => {
    (0, node_test_1.it)("reads the modifiers before the name", () => {
        strict_1.default.deepEqual((0, declaration_1.parseDeclaration)("private readonly id", "field"), {
            ok: true,
            value: { name: "id", access: "private", static: false, readonly: true },
        });
        strict_1.default.deepEqual((0, declaration_1.parseDeclaration)("static protected count", "field"), {
            ok: true,
            value: { name: "count", access: "protected", static: true, readonly: false },
        });
        strict_1.default.deepEqual((0, declaration_1.parseDeclaration)("#token", "field"), {
            ok: true,
            value: { name: "#token", access: "private", static: false, readonly: false },
        });
    });
    for (const [text, kind, reason] of [
        ["", "field", /^The field is missing its name$/],
        [
            "privat hp",
            "field",
            /Unknown modifier "privat", must be one of: public, protected, private, static, readonly/,
        ],
        ["public private hp", "field", /Field "hp" cannot be both public and private/],
        ["private public run", "method", /Method "run" cannot be both private and public/],
        ["static static n", "field", /Modifier "static" is used twice/],
        ["protected #x", "field", /Field "#x" is private because of its # and cannot have access modifiers/],
        ["private #run", "method", /Method "#run" is private because of its # and cannot have access modifiers/],
        ["readonly run", "method", /Method "run" cannot be readonly/],
        ["static constructor", "method", /The constructor cannot have modifiers/],
    ]) {
        (0, node_test_1.it)(`refuses "${text}"`, () => {
            const parsed = (0, declaration_1.parseDeclaration)(text, kind);
            strict_1.default.equal(parsed.ok, false);
            if (!parsed.ok)
                strict_1.default.match(parsed.reason, reason);
        });
    }
});
const ACCOUNT = "$class[Account;" +
    "$field[private balance;0]" +
    "$field[protected owner]" +
    "$field[readonly id;7]" +
    "$constructor[$setField[this;owner;$env[owner]];owner]" +
    "$method[private log;$return[logged]]" +
    "$method[deposit;$setField[this;balance;$math[$getField[this;balance]+$env[n]]]$return[$getField[this;balance]];n]" +
    "$method[audit;$return[$callMethod[this;log]]]" +
    "$method[fields;$return[$instanceFields[this]]]" +
    "$method[rename;$setField[this;id;8]]" +
    "]";
(0, node_test_1.describe)("private and protected", () => {
    (0, node_test_1.beforeEach)(() => (0, harness_1.output)(ACCOUNT));
    (0, node_test_1.it)("keep private members to their class", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$new[a;Account;Ann]$callMethod[a;deposit;5]|$callMethod[a;audit]"), "5|logged");
        strict_1.default.match(await (0, harness_1.failure)("$new[a;Account;Ann]$getField[a;balance]"), /Cannot access private member "Account\.balance"/);
        strict_1.default.match(await (0, harness_1.failure)("$new[a;Account;Ann]$setField[a;balance;9]"), /Cannot access private member "Account\.balance"/);
        strict_1.default.match(await (0, harness_1.failure)("$new[a;Account;Ann]$callMethod[a;log]"), /Cannot access private member "Account\.log"/);
    });
    (0, node_test_1.it)("let a child reach protected members, but not private ones", async () => {
        await (0, harness_1.output)("$class[Savings;$extends[Account]$method[who;$return[$getField[this;owner]]]$method[peek;$return[$getField[this;balance]]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[s;Savings;Ann]$callMethod[s;who]"), "Ann");
        strict_1.default.match(await (0, harness_1.failure)("$new[s;Savings;Ann]$callMethod[s;peek]"), /Cannot access private member "Account\.balance"/);
        strict_1.default.match(await (0, harness_1.failure)("$new[a;Account;Ann]$getField[a;owner]"), /Cannot access protected member "Account\.owner"/);
    });
    (0, node_test_1.it)("let a parent use a protected member its child declares again", async () => {
        await (0, harness_1.output)("$class[Base;$field[protected hp;1]$method[protected step;base]" +
            "$method[run;$getField[this;hp] $callMethod[this;step]]]" +
            "$class[Child;$extends[Base]$field[protected hp;2]$method[protected step;child]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Child]$callMethod[c;run]"), "2 child");
        strict_1.default.match(await (0, harness_1.failure)("$new[c;Child]$callMethod[c;step]"), /Cannot access protected member "Child\.step"/);
    });
    for (const [what, body, reason] of [
        [
            "a private field of its parent",
            "$field[private balance]",
            /Class "Savings" cannot declare member "balance" because it is private in class "Account"/,
        ],
        [
            "a private method of its parent",
            "$method[log;1]",
            /Class "Savings" cannot declare member "log" because it is private in class "Account"/,
        ],
        [
            "a public method as private",
            "$method[private audit;1]",
            /Member "Savings\.audit" cannot be private because it is public in class "Account"/,
        ],
        [
            "a protected field as private",
            "$field[private owner]",
            /Member "Savings\.owner" cannot be private because it is protected in class "Account"/,
        ],
    ]) {
        (0, node_test_1.it)(`don't let a child declare ${what}`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(`$class[Savings;$extends[Account]${body}]`), reason);
            strict_1.default.equal(await (0, harness_1.output)("$classExists[Savings]"), "false");
        });
    }
    (0, node_test_1.it)("don't let a parent be replaced by one whose private member a child declares", async () => {
        await (0, harness_1.output)("$class[Top;$field[x]]$class[Mid;$extends[Top]]$class[Low;$extends[Mid]$field[s]]");
        strict_1.default.match(await (0, harness_1.failure)("$class[Top;$field[private s]]"), /Class "Low" cannot declare member "s" because it is private in class "Top"/);
        strict_1.default.deepEqual(await (0, harness_1.json)("$classFields[Top]"), ["x"]);
        harness_1.bot.ext.classes.add({ name: "Top", fields: { "private s": "" } }, { name: "Low", extends: "Mid" });
        strict_1.default.deepEqual(await (0, harness_1.json)("$classFields[Low]"), []);
    });
    (0, node_test_1.it)("let a child open a protected member", async () => {
        await (0, harness_1.output)("$class[Open;$extends[Account]$field[owner]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[o;Open;Ann]$getField[o;owner]"), "Ann");
    });
    (0, node_test_1.it)("hide what can't be reached from the lists", async () => {
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[a;Account;Ann]$instanceFields[a]"), { id: 7 });
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[a;Account;Ann]$callMethod[a;fields]"), { balance: 0, owner: "Ann", id: 7 });
        strict_1.default.deepEqual(await (0, harness_1.json)("$classFields[Account]"), ["id"]);
        strict_1.default.deepEqual(await (0, harness_1.json)("$classMethods[Account]"), ["deposit", "audit", "fields", "rename"]);
        strict_1.default.equal(await (0, harness_1.output)("$new[a;Account;Ann]$hasField[a;balance]|$hasField[a;id]"), "false|true");
        strict_1.default.equal(await (0, harness_1.output)("$new[a;Account;Ann]$hasMethod[a;log]|$hasMethod[a;audit]"), "false|true");
    });
});
(0, node_test_1.describe)("code of a method that runs in a copied context", () => {
    (0, node_test_1.beforeEach)(() => (0, harness_1.output)("$class[Base;$method[hi;hi]]" +
        "$class[Watch;$extends[Base]$field[private a;1]$field[protected b;2]$field[#c;3]$field[seen]" +
        "$method[private all;$getField[this;a]$getField[this;b]$getField[this;#c]$super[hi]]" +
        "$method[scoped;$return[$scope[$callMethod[this;all]$super[hi]]]]" +
        "$method[later;$setTimeout[$setField[this;seen;$callMethod[this;all]$super[hi]];1]]]"));
    (0, node_test_1.it)("still reaches its class", async () => {
        const env = {};
        strict_1.default.equal(await (0, harness_1.output)("$new[w;Watch]$callMethod[w;later]$callMethod[w;scoped]", env), "123hihi");
        await (0, promises_1.setTimeout)(50);
        strict_1.default.equal(env.w.seen, "123hihi");
    });
    (0, node_test_1.it)("isn't the code of a custom function the method calls", async () => {
        new forgescript_1.ForgeFunction({
            name: "forgeClassPeek",
            params: ["variable"],
            code: "$return[$getField[$env[variable];a]]",
        }).populate();
        await (0, harness_1.output)("$class[Peek;$field[private a;1]$method[run;$return[$forgeClassPeek[this]]]]");
        strict_1.default.match(await (0, harness_1.failure)("$new[p;Peek]$callMethod[p;run]"), /Cannot access private member "Peek\.a"/);
    });
});
(0, node_test_1.describe)("readonly", () => {
    (0, node_test_1.beforeEach)(() => (0, harness_1.output)(ACCOUNT));
    (0, node_test_1.it)("is set by a default or the constructor, and nowhere else", async () => {
        await (0, harness_1.output)("$class[Tag;$field[readonly v]$constructor[$setField[this;v;$env[v]];v]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[t;Tag;x]$getField[t;v]"), "x");
        strict_1.default.match(await (0, harness_1.failure)("$new[a;Account;Ann]$setField[a;id;8]"), /Field "Account\.id" is readonly`/);
        strict_1.default.match(await (0, harness_1.failure)("$new[a;Account;Ann]$callMethod[a;rename]"), /Field "Account\.id" is readonly/);
    });
    (0, node_test_1.it)("keeps $super[constructor] to constructors", async () => {
        await (0, harness_1.output)("$class[P;$constructor[1]]$class[C;$extends[P]$method[m;$super[constructor]]]");
        strict_1.default.match(await (0, harness_1.failure)("$new[c;C]$callMethod[c;m]"), /\[constructor\] can only be used in a constructor/);
    });
    for (const later of [
        "$setTimeout[$try[$setField[this;v;2]];5]",
        "$async[$wait[5]$try[$setField[this;v;2]]]",
        "$async[$wait[5]$try[$super[constructor]]]",
    ]) {
        (0, node_test_1.it)(`isn't set by what the constructor leaves for later: ${later}`, async () => {
            await (0, harness_1.output)("$class[Base;$field[readonly v;1]$constructor[$setField[this;v;2]]]" +
                `$class[Late;$extends[Base]$constructor[${later}]]` +
                // Its constructor still runs when the one of Late is done
                "$class[Slow;$extends[Late]$constructor[$super[constructor]$wait[20]]]");
            for (const name of ["Late", "Slow"]) {
                const env = {};
                await (0, harness_1.output)(`$new[l;${name}]`, env);
                await (0, promises_1.setTimeout)(40);
                strict_1.default.equal(env.l.v, 1, name);
            }
        });
    }
});
(0, node_test_1.describe)("static", () => {
    (0, node_test_1.beforeEach)(() => (0, harness_1.output)("$class[Counter;" +
        "$field[static count;0]" +
        "$field[static readonly MAX;3]" +
        "$field[private static secret;s]" +
        "$method[static bump;$setStatic[Counter;count;$math[$getStatic[Counter;count]+1]]$return[$getStatic[Counter;count]]]" +
        "$method[static peek;$return[$getStatic[Counter;secret]]]" +
        "$method[static who;$return[$isInstance[this]]]" +
        "$field[static self;$isInstance[this]]" +
        "$method[ask;$return[$callStatic[Counter;who] $getStatic[Counter;self]]]]"));
    (0, node_test_1.it)("keeps one value for the class, across commands", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$callStatic[Counter;bump]|$callStatic[Counter;bump]"), "1|2");
        strict_1.default.equal(await (0, harness_1.output)("$getStatic[Counter;count]"), "2");
    });
    (0, node_test_1.it)("refuses to change a readonly one, and keeps private ones in", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$setStatic[Counter;MAX;5]"), /Static field "Counter\.MAX" is readonly/);
        strict_1.default.equal(await (0, harness_1.output)("$getStatic[Counter;MAX]"), "3");
        strict_1.default.match(await (0, harness_1.failure)("$getStatic[Counter;secret]"), /Cannot access private member "Counter\.secret"/);
        strict_1.default.equal(await (0, harness_1.output)("$callStatic[Counter;peek]"), "s");
    });
    (0, node_test_1.it)("has no this, and isn't mixed up with instance methods", async () => {
        await (0, harness_1.output)(ACCOUNT);
        strict_1.default.equal(await (0, harness_1.output)("$callStatic[Counter;who]"), "false");
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Counter]$callMethod[c;ask]"), "false false", "not the caller's either");
        strict_1.default.match(await (0, harness_1.failure)("$new[c;Counter]$callMethod[c;bump]"), /Method "Counter\.bump" is static and must be called with \$callStatic/);
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Counter]$hasMethod[c;bump]"), "false");
        strict_1.default.match(await (0, harness_1.failure)("$callStatic[Account;deposit;1]"), /Method "Account\.deposit" is not static and must be called on an instance with \$callMethod/);
        strict_1.default.match(await (0, harness_1.failure)("$callStatic[Account;constructor;Ann]"), /The constructor can only be called with \$new, or with \$super in the constructor of a child class/);
    });
    (0, node_test_1.it)("is inherited, and $super reaches the parent's", async () => {
        await (0, harness_1.output)("$class[Base;$field[static n;1]$method[static hi;$return[base]]]" +
            "$class[Kid;$extends[Base]$method[static hi;$return[$super[hi] kid]]]");
        strict_1.default.equal(await (0, harness_1.output)("$callStatic[Kid;hi]|$getStatic[Kid;n]"), "base kid|1");
    });
    (0, node_test_1.it)("belongs to the class that declares it again when it is protected", async () => {
        await (0, harness_1.output)("$class[Base;$field[private static x;base]$method[protected static hi;base]]" +
            "$class[One;$extends[Base]$field[protected static x;one]$method[protected static hi;one]]" +
            ["Base", "One"]
                .map((parent) => `$class[Of${parent};$extends[${parent}]$method[x;$getStatic[One;x]]$method[hi;$callStatic[One;hi]]]`)
                .join(""));
        strict_1.default.equal(await (0, harness_1.output)("$new[k;OfOne]$callMethod[k;x] $callMethod[k;hi]"), "one one");
        strict_1.default.match(await (0, harness_1.failure)("$new[k;OfBase]$callMethod[k;x]"), /Cannot access protected member "One\.x"/);
        strict_1.default.match(await (0, harness_1.failure)("$new[k;OfBase]$callMethod[k;hi]"), /Cannot access protected member "One\.hi"/);
    });
    (0, node_test_1.it)("starts over when the class is declared again", async () => {
        await (0, harness_1.output)("$setStatic[Counter;count;9]$class[Counter;$field[static count;0]]");
        strict_1.default.equal(await (0, harness_1.output)("$getStatic[Counter;count]"), "0");
    });
    (0, node_test_1.it)("refuses a default that reads its own field", async () => {
        await (0, harness_1.output)("$class[L;$field[static x;$getStatic[L;x]]]");
        strict_1.default.match(await (0, harness_1.failure)("$getStatic[L;x]"), /Static field "L\.x" cannot be read in its own default/);
    });
});
(0, node_test_1.describe)("modifiers in class files", () => {
    (0, node_test_1.it)("are written before the name in the keys", async () => {
        harness_1.bot.ext.classes.add({
            name: "F",
            fields: { "private hp": "1", "static readonly MAX": "2" },
            methods: { "static make": "$return[made]" },
        });
        strict_1.default.equal(await (0, harness_1.output)("$getStatic[F;MAX]|$callStatic[F;make]"), "2|made");
        strict_1.default.match(await (0, harness_1.failure)("$new[f;F]$getField[f;hp]"), /Cannot access private member "F\.hp"/);
    });
});
//# sourceMappingURL=modifiers.test.js.map