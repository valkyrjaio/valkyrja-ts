/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ServerResponse } from 'node:http';

import { Container } from '../../../Container/Manager/Container.ts';
import { StatusCode } from '../../Message/Enum/StatusCode.ts';
import { HttpMessageServiceId } from '../../Message/Constant/HttpMessageServiceId.ts';
import { Response } from '../../Message/Response/Response.ts';
import { Stream } from '../../Message/Stream/Stream.ts';
import { HttpResponseException } from '../../Message/Throwable/Exception/HttpResponseException.ts';
import { RequestReceivedHandler } from '../../Middleware/Handler/RequestReceivedHandler.ts';
import { SendingResponseHandler } from '../../Middleware/Handler/SendingResponseHandler.ts';
import { ResponseSentHandler } from '../../Middleware/Handler/ResponseSentHandler.ts';
import { ThrowableCaughtHandler } from '../../Middleware/Handler/ThrowableCaughtHandler.ts';
import { Router } from '../../Routing/Dispatcher/Router.ts';

import type { ContainerContract } from '../../../Container/Manager/Contract/ContainerContract.ts';
import type { HeaderContract } from '../../Message/Header/Contract/HeaderContract.ts';
import type { ServerRequestContract } from '../../Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedHandlerContract } from '../../Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';
import type { SendingResponseHandlerContract } from '../../Middleware/Handler/Contract/SendingResponseHandlerContract.ts';
import type { ResponseSentHandlerContract } from '../../Middleware/Handler/Contract/ResponseSentHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { RouterContract } from '../../Routing/Dispatcher/Contract/RouterContract.ts';
import type { RequestHandlerContract } from './Contract/RequestHandlerContract.ts';

export class RequestHandler implements RequestHandlerContract {
    constructor(
        protected container: ContainerContract = new Container(),
        protected router: RouterContract = new Router(container),
        protected requestReceivedHandler: RequestReceivedHandlerContract = new RequestReceivedHandler(),
        protected throwableCaughtHandler: ThrowableCaughtHandlerContract = new ThrowableCaughtHandler(),
        protected sendingResponseHandler: SendingResponseHandlerContract = new SendingResponseHandler(),
        protected responseSentHandler: ResponseSentHandlerContract = new ResponseSentHandler(),
        protected debug: boolean = false,
    ) {}

    handle(request: ServerRequestContract): ResponseContract {
        let response: ResponseContract;

        try {
            response = this.dispatchRouter(request);
        } catch (throwable) {
            const error = throwable instanceof Error ? throwable : new Error(String(throwable));

            response = this.getResponseFromThrowable(error);

            try {
                // A middleware runs here, so the stage belongs under a guard of its own.
                response = this.throwableCaughtHandler.throwableCaught(
                    this.getDispatchedRequest(request),
                    response,
                    error,
                );
            } catch {
                // The error response stands, because the assignment above never ran.
            }
        }

        this.container.setSingleton(Response.name, response);

        return response;
    }

    send(response: ResponseContract, nodeResponse: ServerResponse): this {
        const statusCode = response.getStatusCode();

        nodeResponse.statusCode = statusCode;
        nodeResponse.statusMessage = response.getReasonPhrase();

        this.sendHeaders(response, nodeResponse);

        const body = response.getBody();
        body.rewind();
        nodeResponse.end(body.getContents());

        return this;
    }

    terminate(request: ServerRequestContract, response: ResponseContract): void {
        this.responseSentHandler.responseSent(this.getDispatchedRequest(request), response);
    }

    run(request: ServerRequestContract, nodeResponse: ServerResponse): void {
        let response = this.handle(request);

        response = this.sendingResponseHandler.sendingResponse(this.getDispatchedRequest(request), response);

        this.container.setSingleton(Response.name, response);

        this.send(response, nodeResponse);
        this.terminate(request, response);
    }

    /**
     * Send the headers of a response.
     */
    protected sendHeaders(response: ResponseContract, nodeResponse: ServerResponse): void {
        for (const header of Object.values(response.getHeaders().getAll())) {
            this.sendHeader(header, nodeResponse);
        }
    }

    /**
     * Send one header.
     */
    protected sendHeader(header: HeaderContract, nodeResponse: ServerResponse): void {
        const lines = this.getHeaderLines(header);

        // Node writes one line for each value of a list; one line stays a string for a later getHeader()
        nodeResponse.setHeader(header.getName(), lines.length === 1 ? String(lines[0]) : lines);
    }

    /**
     * Get the value of each line that sends a header.
     */
    protected getHeaderLines(header: HeaderContract): string[] {
        // A browser does not split a Set-Cookie line, so each cookie needs its own
        if (header.getNormalizedName() === 'set-cookie') {
            return header
                .getValues()
                .map((value) => header.withValues(value).getHeaderLine())
                .filter((line) => line !== '');
        }

        return [header.getHeaderLine()];
    }

    /**
     * Get the request that was dispatched.
     */
    protected getDispatchedRequest(request: ServerRequestContract): ServerRequestContract {
        // RequestReceived middleware can replace the request, and the container holds the one the router got.
        return this.container.isSingleton(HttpMessageServiceId.ServerRequestContract)
            ? this.container.getSingleton<ServerRequestContract>(HttpMessageServiceId.ServerRequestContract)
            : request;
    }

    protected dispatchRouter(request: ServerRequestContract): ResponseContract {
        this.container.setSingleton(HttpMessageServiceId.ServerRequestContract, request);

        const requestAfterMiddleware = this.requestReceivedHandler.requestReceived(request);

        // If the return value after middleware is a response return it.
        if ('getStatusCode' in requestAfterMiddleware) {
            return requestAfterMiddleware;
        }

        const updatedRequest = requestAfterMiddleware;

        this.container.setSingleton(HttpMessageServiceId.ServerRequestContract, updatedRequest);

        return this.router.dispatch(updatedRequest);
    }

    protected getResponseFromThrowable(throwable: Error): ResponseContract {
        if (this.debug) {
            throw throwable;
        }

        if (throwable instanceof HttpResponseException) {
            return throwable.getResponse() ?? this.getDefaultErrorResponseForHttpException(throwable);
        }

        return this.getDefaultErrorResponse();
    }

    protected getDefaultErrorResponse(): ResponseContract {
        const body = new Stream();
        body.write('Unknown Server Error Occurred');
        body.rewind();

        return new Response(body, StatusCode.INTERNAL_SERVER_ERROR);
    }

    protected getDefaultErrorResponseForHttpException(httpException: HttpResponseException): ResponseContract {
        const statusCode = httpException.getStatusCode();
        const body = new Stream();

        body.write('Unknown Server Error Occurred - ' + httpException.getTraceCode());
        body.rewind();

        return new Response(body, statusCode);
    }
}
