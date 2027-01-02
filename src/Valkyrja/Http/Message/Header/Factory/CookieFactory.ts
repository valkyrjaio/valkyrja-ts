/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { unescape } from 'node:querystring';

import { ParamFactory } from '../../Param/Factory/ParamFactory.ts';

export abstract class CookieFactory {
    static parseCookieHeader(cookieHeader: string): Record<string, string[]> {
        const pattern =
            /(?:^[\n \t]*|; )(?<name>[!#$%&'*+\-.0-9A-Z^_`a-z|~]+)=(?<DQUOTE>"?)(?<value>[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]*)\k<DQUOTE>(?=[\n \t]*$|; )/g;
        const pairs = Array.from(cookieHeader.matchAll(pattern), (match): [string, string] => {
            // Both groups take part in every match
            const { name, value } = match.groups as Record<'name' | 'value', string>;

            // decodeURIComponent throws for a malformed escape, and a client can send one. A plus sign is a space of
            // a form, and it goes first, because an escaped plus sign stays a plus sign.
            return [name, unescape(value.replaceAll('+', ' '))];
        });

        return ParamFactory.getGrouped(pairs);
    }

    static convertCookieArrayToHeaderString(cookies: Record<string, string>): string {
        return Object.entries(cookies)
            .map(([key, value]) => CookieFactory.combineKeyAndValue(key, value))
            .join('; ');
    }

    static combineKeyAndValue(key: string, value: string): string {
        return `${key}=${value}`;
    }
}
