/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { RouteCollectionContract } from './Contract/RouteCollectionContract.ts';
import type { RouteContract } from '../Data/Contract/RouteContract.ts';
import { CliRoutingData } from '../Data/CliRoutingData.ts';
import { CliRoutingInvalidRouteNameException } from '../Throwable/Exception/CliRoutingInvalidRouteNameException.ts';

export class RouteCollection implements RouteCollectionContract {
    // A Map, not an object, because an object has members of its own, such as `constructor`.
    protected routes = new Map<string, () => RouteContract>();

    getData(): CliRoutingData {
        return new CliRoutingData(Object.fromEntries(this.routes));
    }

    setFromData(data: CliRoutingData): void {
        this.routes = new Map(Object.entries(data.routes));
    }

    add(...commands: RouteContract[]): this {
        for (const command of commands) {
            this.routes.set(command.getName(), () => command);
        }
        return this;
    }

    get(name: string): RouteContract {
        const route = this.routes.get(name);

        if (route !== undefined) {
            return this.ensureRoute(route);
        }

        throw new CliRoutingInvalidRouteNameException(`The route \`${name}\` was not found.`);
    }

    has(name: string): boolean {
        return this.routes.has(name);
    }

    all(): Map<string, RouteContract> {
        const result = new Map<string, RouteContract>();

        for (const [name, route] of this.routes) {
            result.set(name, this.ensureRoute(route));
        }

        return result;
    }

    protected ensureRoute(route: () => RouteContract): RouteContract {
        return route();
    }
}
