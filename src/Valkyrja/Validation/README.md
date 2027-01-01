# Validation

## Introduction

The Validation component holds a rule-based validation system. A rule wraps one
subject value, and the rule reports whether that value is valid. A `Validator`
groups rules by a subject key, runs every rule, and collects each failure.

The component uses no magic. The application builds each rule, passes the
subject to the constructor, and reads plain strings back.

## Rules

A rule extends the abstract `Rule` class. The constructor takes the subject and
the error message:

```ts
export abstract class Rule implements RuleContract {
    constructor(
        protected subject: unknown,
        protected errorMessage: string,
    ) {}

    getSubject(): unknown {
        return this.subject;
    }

    abstract isValid(): boolean;

    validate(): void {
        if (!this.isValid()) {
            throw new ValidationRuleFailureException(this.errorMessage);
        }
    }
}
```

The base class supplies `validate()`. A concrete rule implements `isValid()`.
`validate()` throws `ValidationRuleFailureException` when `isValid()` returns
`false`.

`RuleContract` declares the three methods:

```ts
export interface RuleContract {
    getSubject(): unknown;
    isValid(): boolean;
    validate(): void;
}
```

A rule that takes an extra argument puts that argument between the subject and
the error message:

```ts
constructor(
    subject: unknown,
    protected readonly min: number,
    errorMessage: string,
)
```

### Available rules

**Identity and presence** — `Rule/Is/`

| Class       | Extra argument   | Passes when                                           |
| :---------- | :--------------- | :---------------------------------------------------- |
| `Required`  | —                | The subject is truthy                                 |
| `NotEmpty`  | —                | The subject is not `''`, `null`, or `undefined`       |
| `IsEmpty`   | —                | The subject is `''`, `null`, or `undefined`           |
| `Equal`     | `value: unknown` | The subject is strictly equal to the value            |
| `NotEqual`  | `value: unknown` | The subject is not strictly equal to the value        |
| `IsString`  | —                | `typeof` the subject is `'string'`                    |
| `IsNumeric` | —                | The subject is a number, or text in decimal form      |
| `IsBool`    | —                | `typeof` the subject is `'boolean'`                   |

`IsNumeric` fails `NaN`, empty text, blank text, and hexadecimal text such as
`'0x1A'`. It passes a sign and an exponent. It also passes spaces, tabs, line breaks,
vertical tabs, and form feeds around the number, but no other blank character, such as
a no-break space.

Note that `NotEmpty` and `IsEmpty` test three values only. A `0`, a `false`, and
an empty array each pass `NotEmpty`. `Required` uses a truthy test instead, so
`Required` rejects `0` and `false`.

**String rules** — `Rule/String/`. Each one first tests that the subject is a
string.

| Class        | Extra argument   | Passes when                                    |
| :----------- | :--------------- | :--------------------------------------------- |
| `Min`        | `min: number`    | The length is `min` or more                    |
| `Max`        | `max: number`    | The length is `max` or fewer                   |
| `Contains`   | `needle: string` | The subject contains the needle                |
| `StartsWith` | `needle: string` | The subject starts with the needle             |
| `EndsWith`   | `needle: string` | The subject ends with the needle               |
| `Alpha`      | —                | The subject matches `/^[a-zA-Z]+$/`            |
| `Lowercase`  | —                | The subject equals its own `toLowerCase()`     |
| `Uppercase`  | —                | The subject equals its own `toUpperCase()`     |
| `Regex`      | `regex: string`  | The subject is not `''`, and the regex matches |
| `Email`      | —                | The subject matches the pattern for an email   |

Note that `Regex` takes the pattern as a string, and it builds a `RegExp` from
that string. The string carries no delimiter and no flag.

Note that `Email` tests the pattern `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.

**Number rules** — `Rule/Int/`

| Class         | Extra argument | Passes when                                    |
| :------------ | :------------- | :--------------------------------------------- |
| `GreaterThan` | `min: number`  | The subject is a number, and it is above `min` |
| `LessThan`    | `max: number`  | The subject is a number, and it is below `max` |

Note that both rules test `typeof` the subject for `'number'`. A numeric string
fails.

**This port ships no ORM rule.** There is no `EntityExists` and no
`EntityNotExists`, because the port has no ORM component.

### Default error messages

`ErrorMessage` holds a default message for each rule:

```ts
import { ErrorMessage } from '@valkyrjaio/valkyrja/Validation/Constant/ErrorMessage.ts';

new Required(name, ErrorMessage.REQUIRED);
```

The constructor takes the message, so nothing reads these constants for you.
Pass one, or pass a message of your own.

Note that `ErrorMessage` holds `ENTITY_EXISTS` and `ENTITY_NOT_EXISTS`. No rule
in this port uses either constant.

### Writing a rule

Extend `Rule` and implement `isValid()`:

```ts
import { Rule } from '@valkyrjaio/valkyrja/Validation/Rule/Abstract/Rule.ts';

export class StrongPassword extends Rule {
    isValid(): boolean {
        return (
            typeof this.subject === 'string' &&
            this.subject.length >= 12 &&
            /[A-Z]/.test(this.subject) &&
            /[0-9]/.test(this.subject)
        );
    }
}
```

## The Validator

`ValidatorContract` declares five methods:

```ts
export interface ValidatorContract {
    setRules(rules: Record<string, RuleContract[]>): void;
    isValid(): boolean;
    getErrorMessages(): Record<string, string>;
    hasFirstErrorMessage(): boolean;
    getFirstErrorMessage(): string;
}
```

The `Validator` constructor also takes the rules, so `setRules()` is optional:

```ts
constructor(protected rules: Record<string, RuleContract[]> = {}) {}
```

`isValid()` of the validator runs every rule for every key. It stores the message
under that key. It returns `true` when no key holds a message.

Every call starts with no failures, so you can give a validator new rules and run it
again:

```ts
validator.setRules({ name: [new Required('', 'Name is required.')] });
validator.isValid(); // false

validator.setRules({ name: [new Required('John', 'Name is required.')] });
validator.isValid(); // true, and getErrorMessages() returns {}
```

The validator catches a `ValidationRuleFailureException` only. Any other error that
a rule throws stops the run, and it reaches the caller of `isValid()`. A rule that
reads a property off a `null` subject throws a `TypeError`, so guard the subject's
type in the `isValid()` of the rule, the way each rule above does.

`Regex` throws a `SyntaxError` for a pattern that JavaScript cannot read. It reads
the pattern only when the subject is text that is not empty. Any other subject fails
the rule.

Warning: `getErrorMessages()` returns one message for each key, and not a list.
A second failing rule for the same key overwrites the message of the first.

Warning: `getErrorMessages()`, `hasFirstErrorMessage()` and `getFirstErrorMessage()`
report the last call to `isValid()` only. Call `isValid()` again after each change of
the rules.

Each stored message carries the key as a prefix:

```ts
this.errorMessages[subject] = `${subject}: ${e.message}`;
```

`getFirstErrorMessage()` returns the first message, and it returns `''` when no
rule failed.

**No provider publishes the validator.** The Validation component declares no
binding key and no service provider. The application builds a `Validator`
itself. See [Container](../Container/README.md) to register one.

## A complete example

```ts
import { NotEmpty } from '@valkyrjaio/valkyrja/Validation/Rule/Is/NotEmpty.ts';
import { Required } from '@valkyrjaio/valkyrja/Validation/Rule/Is/Required.ts';
import { Email } from '@valkyrjaio/valkyrja/Validation/Rule/String/Email.ts';
import { Max } from '@valkyrjaio/valkyrja/Validation/Rule/String/Max.ts';
import { Min } from '@valkyrjaio/valkyrja/Validation/Rule/String/Min.ts';
import { Validator } from '@valkyrjaio/valkyrja/Validation/Validator/Validator.ts';

const validator = new Validator({
    email: [
        new Required(email, 'Email is required.'),
        new NotEmpty(email, 'Email cannot be empty.'),
        new Email(email, 'Must be a valid email address.'),
    ],
    name: [
        new Required(name, 'Name is required.'),
        new Min(name, 3, 'Name must be at least 3 characters.'),
        new Max(name, 100, 'Name must not exceed 100 characters.'),
    ],
});

if (!validator.isValid()) {
    const errors = validator.getErrorMessages();
    // { email: 'email: Must be a valid email address.' }
}
```

## Exceptions

| Class                            | Extends                      |
| :------------------------------- | :--------------------------- |
| `ValidationRuleFailureException` | `ValidationRuntimeException` |

`ValidationRuntimeException` and `ValidationInvalidArgumentException` are the
abstract bases. Both implement `ValidationThrowable`. See
[Throwable](../Throwable/README.md) for the hierarchy.
