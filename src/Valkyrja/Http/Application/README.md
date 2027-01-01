# The Http Application

## Introduction

`Http/Application` boots an HTTP application. It builds on the Application component,
which holds what the application of every protocol shares. The
[Application README](../../Application/README.md) covers the base config properties, the
bootstrap sequence, and the provider hierarchy.

| Class                                         | Is                                                        |
| :-------------------------------------------- | :-------------------------------------------------------- |
| `Kernel/Contract/ApplicationContract`         | The HTTP application contract                             |
| `Kernel/Valkyrja`                             | The HTTP application                                      |
| `Kernel/ChildApplication`                     | The HTTP application of one request                       |
| `Provider/Contract/ComponentProviderContract` | The contract of a component provider with HTTP routes     |
| `Provider/HttpApplicationComponentProvider`   | The components that an HTTP application needs             |
| `Data/Contract/HttpConfigContract`            | The HTTP application config                               |
| `Data/HttpConfig`                             | The default implementation of the HTTP application config |
| `Entry/App`                                   | The default entry class                                   |
| `Entry/Abstract/App`                          | The boot steps that every HTTP entry class shares         |
| `Entry/Abstract/WorkerApp`                    | The base for a persistent runtime                         |
| `Entry/Node/NodeApp`                          | The entry class for a persistent Node server              |
| `Constant/HttpApplicationServiceId`           | The service ids of the two contracts above                |

## Configuration

`HttpConfigContract` extends the shared `ConfigContract`. It adds
[the limit of a request body](#the-limit-of-a-request-body), and one list of middleware
binding keys for each HTTP stage:

| List                        | Stage             |
| :-------------------------- | :---------------- |
| `requestReceivedMiddleware` | `RequestReceived` |
| `routeMatchedMiddleware`    | `RouteMatched`    |
| `routeNotMatchedMiddleware` | `RouteNotMatched` |
| `routeDispatchedMiddleware` | `RouteDispatched` |
| `throwableCaughtMiddleware` | `ThrowableCaught` |
| `sendingResponseMiddleware` | `SendingResponse` |
| `responseSentMiddleware`    | `ResponseSent`    |

`HttpConfig` implements the contract. Each list is empty by default, and `providers`
holds `HttpApplicationComponentProvider`. Extend it to name the component provider of
your application:

```ts
import { ApplicationInfo } from '@valkyrjaio/valkyrja/Application/Constant/ApplicationInfo.ts';
import { HttpConfig } from '@valkyrjaio/valkyrja/Http/Application/Data/HttpConfig.ts';

export class Config extends HttpConfig {
    constructor(dir: string, key: string) {
        super(
            'App',
            dir,
            ApplicationInfo.VERSION,
            'production',
            false,
            'UTC',
            key,
            'App/Provider/Data',
            'App/Provider/Data',
            [new AppHttpComponentProvider()],
        );
    }
}
```

A class can also implement `HttpConfigContract` directly. It then declares every property
itself.

## The component provider

`HttpApplicationComponentProvider` names `ApplicationComponentProvider` first, and then
the HTTP message, middleware, routing, and server components. It registers no command. A
CLI application that lists the HTTP routes names `HttpRoutingCliComponentProvider` beside
this provider.

A component provider that declares HTTP routes implements Http's
`ComponentProviderContract`, which extends the shared contract:

```ts
import { HttpApplicationComponentProvider } from '@valkyrjaio/valkyrja/Http/Application/Provider/HttpApplicationComponentProvider.ts';

import type { ApplicationContract } from '@valkyrjaio/valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ComponentProviderContract as SharedComponentProviderContract } from '@valkyrjaio/valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';
import type { ComponentProviderContract } from '@valkyrjaio/valkyrja/Http/Application/Provider/Contract/ComponentProviderContract.ts';

export class AppHttpComponentProvider implements ComponentProviderContract {
    getComponentProviders(_app: ApplicationContract): SharedComponentProviderContract[] {
        return [new HttpApplicationComponentProvider()];
    }

    getContainerProviders(_app: ApplicationContract): ServiceProviderContract[] {
        return [new AppHttpServiceProvider()];
    }

    getHttpProviders(_app: ApplicationContract): HttpRouteProviderContract[] {
        return [new AppHttpRouteProvider()];
    }

    // getEventProviders() and getCliProviders() each return [].
}
```

## The application

`Kernel/Contract/ApplicationContract` extends the shared `ApplicationContract`. Its
`getHttpProviders()` returns the HTTP route providers that the component providers
declare.

The boot registers the application under the shared id and under Http's id, and both
resolve to the same object:

```ts
const app = container.getSingleton<ApplicationContract>(HttpApplicationServiceId.ApplicationContract);

const routeProviders = app.getHttpProviders();
```

The boot also registers the config under `HttpApplicationServiceId.HttpConfigContract`.
Two steps of the entry class do this work, `bindApplication()` and `bindConfig()`. An
override of either one calls its parent.

## Entry points

`App` and `NodeApp` both open a server and listen on the port. They differ in when they
boot:

| Class     | Boots            |
| :-------- | :--------------- |
| `App`     | On each request  |
| `NodeApp` | Once, at startup |

```ts
import { HttpConfig } from '@valkyrjaio/valkyrja/Http/Application/Data/HttpConfig.ts';
import { App } from '@valkyrjaio/valkyrja/Http/Application/Entry/App.ts';

App.run(new HttpConfig(), 3000);
```

Warning: `App.handle()` calls `start()` on every request, so every request pays the full
boot cost. Use `NodeApp` for a process that serves more than one request:

```ts
import { NodeApp } from '@valkyrjaio/valkyrja/Http/Application/Entry/Node/NodeApp.ts';

NodeApp.run(new HttpConfig(), 3000);
```

Both classes call `receiveRequest()` first. It reads the body and builds the request. Where
it cannot build one, no middleware runs:

| The node request                                        | The answer                        |
| :------------------------------------------------------ | :-------------------------------- |
| Is not valid, such as a request with the host `a:99999` | 400, by `handleInvalidRequest()`  |
| Has a body above the limit                              | 413, by `handleTooLargeRequest()` |
| Ends because the client breaks off                      | None                              |

Override one of the two methods to send another response:

```ts
import { NodeApp } from '@valkyrjaio/valkyrja/Http/Application/Entry/Node/NodeApp.ts';

export class AppNode extends NodeApp {
    static override handleInvalidRequest(nodeResponse: ServerResponse): void {
        nodeResponse.writeHead(400, { connection: 'close' });
        nodeResponse.end('The request is not valid.');
    }
}
```

`createServer()` and `listen()` are runtime seams. A test can substitute a double for each
one, so it opens no socket.

### The limit of a request body

The entry reads a request body into memory, and it keeps no more than `requestBodyLimit`
of the config, which is 8 MiB by default. Set the limit in your config:

```ts
class AppConfig extends HttpConfig {
    override readonly requestBodyLimit: number = 32 * 1024 * 1024;
}
```

Warning: each request in progress can hold a body as large as the limit, and its form and
its files take more memory. Send a very large file to a file store rather than raise the
limit for every route.

## Serving many requests from one process

`NodeApp.run()` boots once, and it captures the container data. `WorkerApp.handle()`
receives the request, and it then builds a child container and a child application for each request:

```ts
const childContainer = this.getChildContainer(app, data);
const childApp = this.getChildApplication(app, childContainer);

this.bootstrapChildContainer(childApp, childContainer);
this.handleRequest(childContainer, request, nodeResponse);
```

`bootstrapChildContainer()` registers the child application under the shared id and under
Http's id, so neither one resolves to the parent application. The child container keeps
request state out of the parent. See [Container](../../Container/README.md) for the
resolution order and for what the child copies.

`bootstrapParentServices()` resolves the route collection once in the parent, so every
child reads one collection. Override it to resolve more services that the requests share,
and call the parent method.
