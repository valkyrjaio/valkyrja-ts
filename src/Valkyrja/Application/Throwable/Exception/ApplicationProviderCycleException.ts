/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ApplicationInvalidArgumentException } from './Abstract/ApplicationInvalidArgumentException.ts';

export class ApplicationProviderCycleException extends ApplicationInvalidArgumentException {
    constructor(provider: string, path: readonly string[], options?: ErrorOptions) {
        super(
            `Component provider \`${provider}\` names itself through its dependencies: ${[...path, provider].join(' -> ')}.`,
            options,
        );
        this.name = 'ApplicationProviderCycleException';
    }
}
