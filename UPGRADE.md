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
