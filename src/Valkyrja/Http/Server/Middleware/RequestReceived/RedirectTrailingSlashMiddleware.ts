/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { RedirectResponse } from '../../../Message/Response/RedirectResponse.ts';
import { Scheme } from '../../../Message/Uri/Enum/Scheme.ts';
import { Uri } from '../../../Message/Uri/Uri.ts';

import type { ServerRequestContract } from '../../../Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../Message/Response/Contract/ResponseContract.ts';
import type { RedirectResponseContract } from '../../../Message/Response/Contract/RedirectResponseContract.ts';
import type { UriContract } from '../../../Message/Uri/Contract/UriContract.ts';
import type { RequestReceivedMiddlewareContract } from '../../../Middleware/Contract/RequestReceivedMiddlewareContract.ts';
import type { RequestReceivedHandlerContract } from '../../../Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';

export class RedirectTrailingSlashMiddleware implements RequestReceivedMiddlewareContract {
    requestReceived(
        request: ServerRequestContract,
        handler: RequestReceivedHandlerContract,
    ): ServerRequestContract | ResponseContract {
        if (this.shouldRedirectRequest(request)) {
            const uri = this.createBeforeRedirectUri(request.getUri());

            return this.createBeforeRedirectResponse(uri);
        }

        return handler.requestReceived(request);
    }

    protected shouldRedirectRequest(request: ServerRequestContract): boolean {
        const path = request.getUri().getPath();

        return path !== '/' && path.endsWith('/');
    }

    protected createBeforeRedirectUri(uri: UriContract): UriContract {
        const path = '/' + uri.getPath().replace(/^\/+|\/+$/g, '');

        // Behind a proxy the scheme and the host can differ from the ones that the client used
        return new Uri(Scheme.EMPTY, '', '', '', 0, path, uri.getQuery(), uri.getFragment());
    }

    protected createBeforeRedirectResponse(uri: UriContract): RedirectResponseContract {
        return RedirectResponse.createFromUri(uri);
    }
}
