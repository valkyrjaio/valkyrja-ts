/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export abstract class ParamFactory {
    /**
     * Group pairs by name, with the values of each name in order.
     */
    static getGrouped(pairs: Iterable<[string, string]>): Record<string, string[]> {
        const params = new Map<string, string[]>();

        for (const [name, value] of pairs) {
            const values = params.get(name);

            if (values === undefined) {
                params.set(name, [value]);
            } else {
                values.push(value);
            }
        }

        // fromEntries makes `__proto__` a plain name, and an assignment does not
        return Object.fromEntries(params);
    }
}
