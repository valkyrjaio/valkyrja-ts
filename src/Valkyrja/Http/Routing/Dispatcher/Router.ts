/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { unescape } from 'node:querystring';

import { Container } from '../../../Container/Manager/Container.ts';
import { HeaderName } from '../../Message/Constant/HeaderName.ts';
import { allRequestMethods, RequestMethod } from '../../Message/Enum/RequestMethod.ts';
import { StatusCode } from '../../Message/Enum/StatusCode.ts';
import { HeaderCollection } from '../../Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../Message/Header/Header.ts';
import { ResponseFactory } from '../../Message/Response/Factory/ResponseFactory.ts';
import { RouteDispatchedHandler } from '../Middleware/Handler/RouteDispatchedHandler.ts';
import { RouteMatchedHandler } from '../Middleware/Handler/RouteMatchedHandler.ts';
import { RouteNotMatchedHandler } from '../Middleware/Handler/RouteNotMatchedHandler.ts';
import { SendingResponseHandler } from '../../Middleware/Handler/SendingResponseHandler.ts';
import { ResponseSentHandler } from '../../Middleware/Handler/ResponseSentHandler.ts';
import { ThrowableCaughtHandler } from '../../Middleware/Handler/ThrowableCaughtHandler.ts';
import { RouteCollection } from '../Collection/RouteCollection.ts';
import { HttpRoutingServiceId } from '../Constant/HttpRoutingServiceId.ts';
import { Matcher } from '../Matcher/Matcher.ts';

import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { ServerRequestContract } from '../../Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../Message/Response/Contract/ResponseContract.ts';
import type { ResponseFactoryContract } from '../../Message/Response/Factory/Contract/ResponseFactoryContract.ts';
import type { RouteDispatchedHandlerContract } from '../Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts';
import type { RouteMatchedHandlerContract } from '../Middleware/Handler/Contract/RouteMatchedHandlerContract.ts';
import type { RouteNotMatchedHandlerContract } from '../Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts';
import type { SendingResponseHandlerContract } from '../../Middleware/Handler/Contract/SendingResponseHandlerContract.ts';
import type { ResponseSentHandlerContract } from '../../Middleware/Handler/Contract/ResponseSentHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { RouteContract } from '../Data/Contract/RouteContract.ts';
import type { MatcherContract } from '../Matcher/Contract/MatcherContract.ts';
import type { RouterContract } from './Contract/RouterContract.ts';

export class Router implements RouterContract {
    constructor(
        protected container: ContainerContract = new Container(),
        protected matcher: MatcherContract = new Matcher(new RouteCollection(), container),
        protected responseFactory: ResponseFactoryContract = new ResponseFactory(),
        protected throwableCaughtHandler: ThrowableCaughtHandlerContract = new ThrowableCaughtHandler(),
        protected routeMatchedHandler: RouteMatchedHandlerContract = new RouteMatchedHandler(),
        protected routeNotMatchedHandler: RouteNotMatchedHandlerContract = new RouteNotMatchedHandler(),
        protected routeDispatchedHandler: RouteDispatchedHandlerContract = new RouteDispatchedHandler(),
        protected sendingResponseHandler: SendingResponseHandlerContract = new SendingResponseHandler(),
        protected responseSentHandler: ResponseSentHandlerContract = new ResponseSentHandler(),
    ) {}

    dispatch(request: ServerRequestContract): ResponseContract {
        const matchedRoute = this.attemptToMatchRoute(request);

        if (!(matchedRoute instanceof Object && 'getPath' in matchedRoute)) {
            return this.routeNotMatchedHandler.routeNotMatched(request, matchedRoute);
        }

        return this.dispatchRoute(request, matchedRoute);
    }

    dispatchRoute(request: ServerRequestContract, route: RouteContract): ResponseContract {
        this.routeMatched(route);

        const routeAfterMiddleware = this.routeMatchedHandler.routeMatched(request, route);

        if (!('getPath' in routeAfterMiddleware)) {
            return routeAfterMiddleware;
        }

        const matchedRoute = routeAfterMiddleware;

        this.container.setSingleton<RouteContract>(HttpRoutingServiceId.RouteContract, matchedRoute);

        const handler = matchedRoute.getHandler();
        const response = handler(this.container, matchedRoute);

        return this.routeDispatchedHandler.routeDispatched(request, response, matchedRoute);
    }

    protected attemptToMatchRoute(request: ServerRequestContract): RouteContract | ResponseContract {
        // decodeURIComponent throws for a malformed escape, and a client can send one
        const requestPath = unescape(request.getUri().getPath());
        const route = this.matcher.match(requestPath, request.getMethod());

        if (route !== null) {
            return route;
        }

        if (this.matcher.match(requestPath, RequestMethod.ANY) !== null) {
            return this.responseFactory.createResponse(
                null,
                StatusCode.METHOD_NOT_ALLOWED,
                new HeaderCollection(new Header(HeaderName.ALLOW, ...this.getAllowedRequestMethods(requestPath))),
            );
        }

        return this.responseFactory.createResponse(null, StatusCode.NOT_FOUND);
    }

    /**
     * Get the request methods that a path matches a route under.
     *
     * @param path - The path
     */
    protected getAllowedRequestMethods(path: string): RequestMethod[] {
        return allRequestMethods().filter((requestMethod) => this.matcher.match(path, requestMethod) !== null);
    }

    protected routeMatched(route: RouteContract): void {
        this.routeMatchedHandler.add(...route.getRouteMatchedMiddleware());
        this.routeDispatchedHandler.add(...route.getRouteDispatchedMiddleware());
        this.throwableCaughtHandler.add(...route.getThrowableCaughtMiddleware());
        this.sendingResponseHandler.add(...route.getSendingResponseMiddleware());
        this.responseSentHandler.add(...route.getResponseSentMiddleware());

        this.container.setSingleton<RouteContract>(HttpRoutingServiceId.RouteContract, route);
    }
}
