# Upgrade Guide

What to change in an application when it moves to the next major version. The
newest version comes first.

## From 26 to 27

### Before You Start

Upgrade the application to the latest version 26 release first. This guide starts
from that release.

### Validation

#### The `Email` rule moves to the rules for text

This change affects an application that uses the `Email` rule. Replace the path:

| Version 26                                         | Version 27                                             |
| :------------------------------------------------- | :----------------------------------------------------- |
| `@valkyrjaio/valkyrja/Validation/Rule/Is/Email.ts` | `@valkyrjaio/valkyrja/Validation/Rule/String/Email.ts` |

```ts
// Before
import { Email } from '@valkyrjaio/valkyrja/Validation/Rule/Is/Email.ts';

// After
import { Email } from '@valkyrjaio/valkyrja/Validation/Rule/String/Email.ts';
```

#### `validateRules()` of the validator is now `isValid()`

This change affects an application that calls `validateRules()` on a validator, or
that has its own implementation of `ValidatorContract`. It also affects a class that
extends `Validator` and overrides the method.

Rename each call and each method:

```ts
// Before
if (!validator.validateRules()) {
    return validator.getErrorMessages();
}

// After
if (!validator.isValid()) {
    return validator.getErrorMessages();
}
```

Warning: an override with the old name never runs. TypeScript reports it only when
the method has the `override` modifier.
