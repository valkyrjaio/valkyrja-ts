/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { HttpRequestInvalidMethodException } from '../Request/Throwable/Exception/HttpRequestInvalidMethodException.ts';

export enum RequestMethod {
    GET = 'GET',
    HEAD = 'HEAD',
    POST = 'POST',
    PUT = 'PUT',
    DELETE = 'DELETE',
    CONNECT = 'CONNECT',
    OPTIONS = 'OPTIONS',
    TRACE = 'TRACE',
    PATCH = 'PATCH',
    ANY = 'ANY',
}

export function allRequestMethods(): RequestMethod[] {
    return [
        RequestMethod.GET,
        RequestMethod.HEAD,
        RequestMethod.POST,
        RequestMethod.PUT,
        RequestMethod.DELETE,
        RequestMethod.CONNECT,
        RequestMethod.OPTIONS,
        RequestMethod.TRACE,
        RequestMethod.PATCH,
    ];
}

export function requestMethodFrom(value: string): RequestMethod {
    const method = Object.values(RequestMethod).find((candidate) => (candidate as string) === value);

    if (method === undefined) {
        throw new HttpRequestInvalidMethodException(`Unknown request method: ${value}`);
    }

    return method;
}
