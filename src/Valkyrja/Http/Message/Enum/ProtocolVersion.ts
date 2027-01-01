/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { HttpMessageInvalidProtocolVersionException } from '../Throwable/Exception/HttpMessageInvalidProtocolVersionException.ts';

export enum ProtocolVersion {
    V1 = '1.0',
    V1_1 = '1.1',
    V2 = '2',
    V3 = '3',
}

export function protocolVersionFrom(value: string): ProtocolVersion {
    const version = Object.values(ProtocolVersion).find((candidate) => (candidate as string) === value);

    if (version === undefined) {
        throw new HttpMessageInvalidProtocolVersionException(`Unknown protocol version: ${value}`);
    }

    return version;
}
