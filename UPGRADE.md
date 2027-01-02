# Upgrade Guide

What to change in an application when it moves to the next major version. The
newest version comes first.

## From 26 to 27

### Before You Start

Upgrade the application to the latest version 26 release first. This guide starts
from that release.

#### Node 24.13 is the lowest version

This change affects an application that runs on an earlier Node version. Version 26 runs on
Node 22 or newer.

1. Install Node 24.13 or newer where you develop, test and run the application. Version 26
   runs on it too, so make this change before you upgrade the framework.
2. Correct `engines` in the `package.json` of the application, as the example below shows.

```json
{
    "engines": {
        "node": ">=24.13"
    }
}
```

### Application

#### The application key has no default

This change affects an application that reads `key` of `Config`, `HttpConfig` or `CliConfig`,
and that does not pass a `key` to the constructor. `key` is now an empty string. In
version 26 it is `some_secret_app_key`.

The default was a published key, because every installation of the framework carried the
same one. No component of the framework reads the key.

An application from the version 26 starter app passes `some_secret_app_key` itself, which is a
published key too. Replace it.

1. Pass a secret of your own as `key`. Read it from the secret store of the deployment.
2. Encrypt or sign again each value that you protected with the published key.

```ts
// Before
new HttpConfig();

// After
const key = process.env['APP_KEY'];

if (key === undefined || key === '') {
    throw new Error('APP_KEY is not set.');
}

new HttpConfig('App', process.cwd(), ApplicationInfo.VERSION, 'production', false, 'UTC', key);
```

Warning: the framework does not check the key. Code that encrypts or signs with an empty key
can run without an error, so make your application fail when the key is empty.

#### Only `start()` sets the timezone

This change affects code that calls `app()` of an entry class, or that constructs `Valkyrja`,
without `start()`. It also affects a kernel class of your own that overrides
`bootstrapTimezone()`, and an application with a `timezone` that does not exist. The
constructor of `Valkyrja` no longer writes `process.env.TZ`.

1. Set the timezone in code that does not call `start()`, as the example below shows.
2. Move an override of `bootstrapTimezone()` from your kernel class to your entry class. The
   method is now public and static, and it takes the timezone id.
3. Correct a `timezone` that does not exist. `start()` now throws
   `ApplicationInvalidTimezoneIdException` for it. In version 26 the application started
   without an error. An offset such as `+02:00` is not an id, so use an id such as
   `Etc/GMT-2`.

```ts
// Before
const app = Cli.app(config);

// After: App is the class of Cli/Application/Entry/App.ts
App.bootstrapTimezone(config.timezone);

const app = App.app(config);
```

#### The entry point enables the throwable handler itself

This change affects an application that overrides `getThrowableHandler()` and runs in debug
mode. In version 26 the entry point called a static `enable()` on the class of the handler.
It now calls the instance method `enable()` of `ThrowableHandlerContract`.

1. Move the code of a static `enable()` into the instance method.
2. Check an instance `enable()` that never ran before, because it runs now. The entry
   point that boots for each request runs it each time.

```ts
// Before
export class AppThrowableHandler extends ThrowableHandler {
    static enable(): void {
        showErrorPage();
    }

    enable(): void {}
}

// After
export class AppThrowableHandler extends ThrowableHandler {
    enable(): void {
        showErrorPage();
    }
}
```

#### `bootstrapServices()` registers the config and the application in steps of their own

This change affects an entry class that overrides `bootstrapServices()` and does not call
its parent. `bootstrapServices()` now calls `bindConfig()` and `bindApplication()`. The
entry classes of HTTP and of CLI override both to register the ids of their own protocol.

Delete the override. Move the registration of your own config id into `bindConfig()`, and
the registration of your own application id into `bindApplication()`. Call the parent in
each one:

```ts
// Before
static override bootstrapServices(app: ApplicationContract, container: ContainerContract, config: ConfigContract): void {
    container.setSingleton(ApplicationServiceId.ConfigContract, config);
    container.setSingleton(ApplicationServiceId.Config, config);
    container.setSingleton(AppServiceId.ConfigContract, config);
    container.setSingleton(ContainerServiceId.Contract, container);
    container.setSingleton(ApplicationServiceId.ApplicationContract, app);

    app.publishProviderCallbacks();

    this.loadContainerData(container);
}

// After
static override bindConfig(config: ConfigContract, container: ContainerContract): void {
    super.bindConfig(config, container);

    container.setSingleton(AppServiceId.ConfigContract, config);
}
```

### Http

#### The HTTP application classes move to `Http/Application`

This change affects every application that serves HTTP. Replace each name. A path in the
table starts at `@valkyrjaio/valkyrja/`:

| Version 26                                                 | Version 27                                                      |
| :--------------------------------------------------------- | :-------------------------------------------------------------- |
| `Application/Data/Contract/HttpConfigContract.ts`          | `Http/Application/Data/Contract/HttpConfigContract.ts`          |
| `Application/Data/HttpConfig.ts`                           | `Http/Application/Data/HttpConfig.ts`                           |
| `Application/Entry/Http.ts`, class `Http`                  | `Http/Application/Entry/App.ts`, class `App`                    |
| `Application/Entry/WorkerHttp.ts`, class `WorkerHttp`      | `Http/Application/Entry/Node/NodeApp.ts`, class `NodeApp`       |
| `Application/Kernel/ChildApplication.ts`                   | `Http/Application/Kernel/ChildApplication.ts`                   |
| `Application/Provider/HttpApplicationComponentProvider.ts` | `Http/Application/Provider/HttpApplicationComponentProvider.ts` |
| `ApplicationServiceId.HttpConfigContract`                  | `HttpApplicationServiceId.HttpConfigContract`                   |

```ts
// Before
import { HttpConfig } from '@valkyrjaio/valkyrja/Application/Data/HttpConfig.ts';
import { Http } from '@valkyrjaio/valkyrja/Application/Entry/Http.ts';

Http.run(new HttpConfig());

// After
import { HttpConfig } from '@valkyrjaio/valkyrja/Http/Application/Data/HttpConfig.ts';
import { App } from '@valkyrjaio/valkyrja/Http/Application/Entry/App.ts';

App.run(new HttpConfig());
```

Replace a service id that your code writes as a string.
`Valkyrja.Application.Data.HttpConfigContract` is now
`Valkyrja.Http.Application.Data.HttpConfigContract`. Generate the cache again, because the
generated config can name the old id.

#### The HTTP entry classes build Http's own application

This change affects an application that overrides one of these steps of an HTTP entry class:

| Method                                   | Change                                                            |
| :--------------------------------------- | :---------------------------------------------------------------- |
| `getApplication()`                       | It returns the `ApplicationContract` of `Http/Application/Kernel` |
| `getChildApplication()` of `NodeApp`     | It returns the `ApplicationContract` of `Http/Application/Kernel` |
| `bootstrapChildContainer()` of `NodeApp` | It takes the `ApplicationContract` of `Http/Application/Kernel`   |

1. Extend or construct `Http/Application/Kernel/Valkyrja.ts` in an override of
   `getApplication()`, in place of `Application/Kernel/Valkyrja.ts`.
2. Register the child application under both ids in an override of
   `bootstrapChildContainer()`, as the example below shows.

```ts
// Before
container.setSingleton(ApplicationServiceId.ApplicationContract, app);

// After
container.setSingleton(ApplicationServiceId.ApplicationContract, app);
container.setSingleton(HttpApplicationServiceId.ApplicationContract, app);
```

Warning: an override that registers only the shared id causes no error. Http's id then
resolves to the parent application, which all requests share.

#### The entry points read the request body

This change affects an application that overrides `getRequest()` of an HTTP entry class, that
overrides or calls its `handle()`, or that has its own implementation of `HttpConfigContract`.
It also affects one that receives a request body above 8 MiB, or `multipart/form-data` without
its boundary.

Version 26 gives a request with an empty body, an empty form and no files. The entry points
now read the body before they start on the request, so `handle()` returns a promise. They
answer a body above `requestBodyLimit` with the status code 413 and a multipart body that they
cannot parse with the status code 400, and no middleware runs.

1. Wait for `handle()`, and return a promise from an override.

```ts
// Before
Http.handle(config, nodeRequest, nodeResponse);

// After
await App.handle(config, nodeRequest, nodeResponse);
```

2. Pass the body and the parsed body on in an override of `getRequest()`.

```ts
// Before
static override getRequest(nodeRequest: IncomingMessage): ServerRequestContract {
    return RequestFactory.jsonFromNodeRequest(nodeRequest);
}

// After
static override getRequest(
    nodeRequest: IncomingMessage,
    body?: Uint8Array,
    parsedBody?: ParsedRequestBody,
): ServerRequestContract {
    return RequestFactory.jsonFromNodeRequest(nodeRequest, body, parsedBody);
}
```

3. Add `requestBodyLimit` to your own implementation of `HttpConfigContract`. An
   application that extends `HttpConfig` has the default of 8 MiB, and raises it where it
   accepts a larger body. Generate the cached config again, because one without the
   setting has no limit.

#### Only an HTTP entry class registers `HttpConfigContract`

This change affects an application whose entry class is not an HTTP one, and that resolves
the HTTP config by its id. `HttpConfig` no longer has a static `id`, and the HTTP entry
classes register the config.

An application whose HTTP entry class extends `Application/Entry/Abstract/App.ts` extends
`Http/Application/Entry/Abstract/App.ts` instead, and keeps its own `run()`. Another
application registers the config in its entry class:

```ts
import { HttpApplicationServiceId } from '@valkyrjaio/valkyrja/Http/Application/Constant/HttpApplicationServiceId.ts';

// App is the class of Cli/Application/Entry/App.ts
export class AppCli extends App {
    static override bindConfig(config: ConfigContract, container: ContainerContract): void {
        super.bindConfig(config, container);

        container.setSingleton(HttpApplicationServiceId.HttpConfigContract, config);
    }
}
```

#### `HttpApplicationComponentProvider` names other components

This change affects two applications:

- A CLI application that lists `HttpApplicationComponentProvider` to get the `http:list`
  command. The provider no longer registers the command, so remove the provider from the
  CLI application. A command that reads HTTP boots the HTTP application. See
  [The Cli Application](src/Valkyrja/Cli/Application/README.md#the-component-provider).
- An application that lists both `HttpApplicationComponentProvider` and
  `EventComponentProvider`. The first one now names the Event component, so remove the
  second one.

#### The route stages of the middleware move to `Http/Routing/Middleware`

This change affects an application that has middleware for `RouteMatched`,
`RouteNotMatched` or `RouteDispatched`, or that names a handler of one of these
stages. It also affects an application that calls one of their publishers.

1. Replace each name in the table below.
2. Replace a service id that your code writes as a string. The id of each of these
   handlers now starts with `Valkyrja.Http.Routing.Middleware.Handler`, and it started
   with `Valkyrja.Http.Middleware.Handler`.
3. Replace a call to `publishRouteMatchedHandler()`, `publishRouteNotMatchedHandler()`
   or `publishRouteDispatchedHandler()` of `HttpMiddlewareServiceProvider` with the
   method of the same name of `HttpRoutingServiceProvider`.
   `HttpMiddlewareServiceProvider` no longer has these methods.
4. Move an entry of `publishers()` that binds your own handler for one of these stages from
   a subclass of `HttpMiddlewareServiceProvider` to a subclass of
   `HttpRoutingServiceProvider`. An entry that stays in the old subclass gives no error.
   The application then uses the framework's own handler, because
   `HttpRoutingServiceProvider` binds it later.
5. Generate the cache again. The generated container data names the service ids and the
   provider that publishes them.

A path in the table starts at `@valkyrjaio/valkyrja/`:

| Version 26                                                           | Version 27                                                                   |
| :------------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| `Http/Middleware/Contract/RouteMatchedMiddlewareContract.ts`         | `Http/Routing/Middleware/Contract/RouteMatchedMiddlewareContract.ts`         |
| `Http/Middleware/Handler/Contract/RouteMatchedHandlerContract.ts`    | `Http/Routing/Middleware/Handler/Contract/RouteMatchedHandlerContract.ts`    |
| `Http/Middleware/Handler/RouteMatchedHandler.ts`                     | `Http/Routing/Middleware/Handler/RouteMatchedHandler.ts`                     |
| `Http/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts`      | `Http/Routing/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts`      |
| `Http/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts` | `Http/Routing/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts` |
| `Http/Middleware/Handler/RouteNotMatchedHandler.ts`                  | `Http/Routing/Middleware/Handler/RouteNotMatchedHandler.ts`                  |
| `Http/Middleware/Contract/RouteDispatchedMiddlewareContract.ts`      | `Http/Routing/Middleware/Contract/RouteDispatchedMiddlewareContract.ts`      |
| `Http/Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts` | `Http/Routing/Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts` |
| `Http/Middleware/Handler/RouteDispatchedHandler.ts`                  | `Http/Routing/Middleware/Handler/RouteDispatchedHandler.ts`                  |
| `HttpMiddlewareServiceId.RouteMatchedHandlerContract`                | `HttpRoutingServiceId.RouteMatchedHandlerContract`                           |
| `HttpMiddlewareServiceId.RouteNotMatchedHandlerContract`             | `HttpRoutingServiceId.RouteNotMatchedHandlerContract`                        |
| `HttpMiddlewareServiceId.RouteDispatchedHandlerContract`             | `HttpRoutingServiceId.RouteDispatchedHandlerContract`                        |

```ts
// Before
import type { RouteMatchedMiddlewareContract } from '@valkyrjaio/valkyrja/Http/Middleware/Contract/RouteMatchedMiddlewareContract.ts';

// After
import type { RouteMatchedMiddlewareContract } from '@valkyrjaio/valkyrja/Http/Routing/Middleware/Contract/RouteMatchedMiddlewareContract.ts';
```

#### The UUID and VLID route patterns reject a value that no version generates

This change affects an application with a route parameter that uses `Regex.VLID`,
`Regex.UUID` or the pattern of one UUID version, `Regex.UUID_V4` included. Such a
route no longer matches these values, and the request gets a 404 when no other route
matches the path:

- A UUID with a fourth group that does not start with `8`, `9`, `a` or `b`, in
  either case.
- For `Regex.UUID`, a UUID with a version digit outside `1` to `8`. The nil UUID and the
  max UUID are two of them.
- For `Regex.VLID`, a value with a length that does not belong to its version. Version 1
  has 26 characters, version 2 has 30, version 3 has 22, and version 4 has 18.

A UUID of version 1 to 8 that follows RFC 9562 still matches, and so does a VLID with
the length of its version. Where a route must match one of the other values, give the
parameter a pattern of your own:

```ts
// Before
new Parameter('id', Regex.UUID);

// After
new Parameter('id', '[0-9A-Fa-f]{8}(?:-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}');
```

#### The 413, 418, 422 and 510 status codes have their current names

This change affects an application that uses one of these members of `StatusCode` or
`StatusText`, in `@valkyrjaio/valkyrja/Http/Message/Enum/`.
It also affects an application, a client or a test that compares the reason phrase.

| Code | Version 26               | Version 27              | Source of the current name |
| :--- | :----------------------- | :---------------------- | :------------------------- |
| 413  | `PAYLOAD_TOO_LARGE`      | `CONTENT_TOO_LARGE`     | RFC 9110, section 15.5.14  |
| 418  | `I_AM_A_TEAPOT`          | `IM_A_TEAPOT`           | RFC 2324, section 2.3.2    |
| 422  | `UNPROCESSABLE_ENTITY`   | `UNPROCESSABLE_CONTENT` | RFC 9110, section 15.5.21  |
| 510  | `NOT_EXTENDED_OBSOLETED` | `NOT_EXTENDED`          | RFC 2774, section 7        |

The reason phrases of 413, 418 and 422 change too:

| Code | Version 26             | Version 27              |
| :--- | :--------------------- | :---------------------- |
| 413  | `Payload Too Large`    | `Content Too Large`     |
| 418  | `I Am A Teapot`        | `I'm a teapot`          |
| 422  | `Unprocessable Entity` | `Unprocessable Content` |

The version 26 names of 413 and 422 come from RFC 7231, section 6.5.11, and from
RFC 4918, section 11.2. RFC 9110 gives these codes the current names. RFC 9110 lists 418
as unused, so its name is the phrase of RFC 2324. In the IANA registry, "OBSOLETED" is a
remark on 510 and not a part of its name. The numbers do not change.

1. Replace each name.
2. Replace a phrase that your code compares. Compare the number instead where you can.

```ts
// Before
new Response(body, StatusCode.UNPROCESSABLE_ENTITY);

// After
new Response(body, StatusCode.UNPROCESSABLE_CONTENT);
```

#### A JSON request parses only the media type `application/json`

`JsonServerRequest` now compares the whole media type, in any case. In version 26 it
looked for the text `application/json` in the `Content-Type` header, so it also parsed a
body with the media type `application/json-patch+json`.

This change affects an application that reads `getParsedJson()` of a request with another
media type that contains that text. Parse that body yourself, and give the result to the
request. Check for an empty body first, because `JSON.parse()` throws for it:

```ts
// Before
const params = request.getParsedJson();

// After
const body = request.getBody().toString();
const data = body === '' ? {} : (JSON.parse(body) as Record<string, unknown>);
const jsonRequest = request.withParsedJson(ParsedJsonParamCollection.fromArray(data));
const params = jsonRequest.getParsedJson();
```

#### `RequestFactory` rejects an HTTP version that does not exist

This change affects an application that calls `RequestFactory.fromNodeRequest()` or
`jsonFromNodeRequest()` itself, and an application with clients that send HTTP/0.9. Both
methods now throw `HttpMessageInvalidProtocolVersionException` for a version that does not
exist. In version 26 they read such a request as HTTP/1.1. The versions 1.0, 1.1, 2 and 3
still work, and so do 2.0, which Node reports for HTTP/2, and 3.0.

An entry class of the framework answers such a request with a 400. Catch the exception where
your own code builds the request:

```ts
// Before
const request = RequestFactory.fromNodeRequest(nodeRequest);

// After
let request: ServerRequestContract;

try {
    request = RequestFactory.fromNodeRequest(nodeRequest, body);
} catch (error) {
    if (!(error instanceof HttpInvalidArgumentException)) {
        throw error;
    }

    nodeResponse.writeHead(StatusCode.BAD_REQUEST, { connection: 'close' });
    nodeResponse.end();

    return;
}
```

#### `RequestFactory` reads the target of a `CONNECT` request as a host and a port

This change affects code, such as a test, that builds a `CONNECT` request itself and gives it
to `RequestFactory.fromNodeRequest()` or `jsonFromNodeRequest()`. Both methods now throw
`HttpUriInvalidFromStringException` for a target that is a path. In version 26 they read the
path behind the `Host` header. Pass the host and the port as the target:

```ts
// Before
nodeRequest.method = 'CONNECT';
nodeRequest.url = '/path';

// After
nodeRequest.method = 'CONNECT';
nodeRequest.url = 'example.com:443';
```

#### `UriFactory.fromString()` keeps the path as it is written

In version 26 `UriFactory.fromString()` resolved a dot segment, such as the one in `/a/../b`,
and it changed a backslash to a slash. It now keeps the dot segment, and it percent-encodes
the backslash. The uri of a request comes from the same method. A uri with no path, such as
`http://example.com`, now has an empty path, and in version 26 its path was `/`.

This change affects an application that decides from the path of a request, for example in a
middleware that protects `/admin`, and a route whose parameter can hold `..`.

1. Resolve the path in a `RequestReceived` middleware, as the example below shows. Put it
   before every other middleware of that stage. The router and each later middleware then
   read the resolved path.
2. Check the final path of a file in a route that opens one. An encoded slash is not
   resolved, so `..%2Fsecret` reaches the handler as `../secret`, in both versions.

```ts
export class ResolvePathMiddleware implements RequestReceivedMiddlewareContract {
    requestReceived(
        request: ServerRequestContract,
        handler: RequestReceivedHandlerContract,
    ): ServerRequestContract | ResponseContract {
        const uri = request.getUri();
        const path = new URL('http://localhost' + uri.getPath()).pathname;

        return handler.requestReceived(request.withUri(uri.withPath(path), true));
    }
}
```

Warning: do not resolve the path for a check alone. The router then reads another path than
the check, and a request such as `/admin/..` reaches a route of `/admin` without the check.

#### `HeaderCollectionContract` declares `withoutHeaders()`

This change affects an application that has its own implementation of
`HeaderCollectionContract`.

Add `withoutHeaders()`. It gives a copy without the headers that the caller names, in any
case of the name.

```ts
// Before: the class has no withoutHeaders().

// After
class AppHeaderCollection implements HeaderCollectionContract {
    // The other methods do not change.

    withoutHeaders(...names: string[]): this {
        return names.reduce((collection, name) => collection.withoutHeader(name), this);
    }
}
```

#### `DynamicRouteContract` declares `getParameter()` and `hasParameter()`

This change affects an application that has its own implementation of
`DynamicRouteContract`. A class that extends `DynamicRoute` needs no change.

Add both methods. `getParameter()` gives the parameter with a name, and throws when the
route has none. `hasParameter()` gives whether the route has one.

```ts
// Before: the class has no getParameter() and no hasParameter().

// After
class AppDynamicRoute implements DynamicRouteContract {
    // The other methods do not change.

    getParameter(name: string): ParameterContract {
        const parameter = this.getParameters().find((candidate) => candidate.getName() === name);

        if (parameter === undefined) {
            throw new HttpRoutingInvalidRouteParameterException(`No parameter has the name '${name}'`);
        }

        return parameter;
    }

    hasParameter(name: string): boolean {
        return this.getParameters().some((parameter) => parameter.getName() === name);
    }
}
```

#### The container holds the matched route under its service id

This change affects code that reads the matched Http route from the container. The router
registers the route under `HttpRoutingServiceId.RouteContract`. In version 26 the key is the
text `'RouteContract'`, which no longer resolves.

Read the route with the service id.

```ts
// Before
const route = container.getSingleton<RouteContract>('RouteContract');

// After
const route = container.getSingleton<RouteContract>(HttpRoutingServiceId.RouteContract);
```

#### A collection of uploaded files holds a list for each name

This change affects an application that builds an `UploadedFileCollection`, that calls
`getAll()`, `getOnly()`, `getAllExcept()`, `with()` or `withAdded()` of one, or that has
its own implementation of `UploadedFileCollectionContract`.

`get()` still gives one file, which is the first file of the name. The new `getValues()`
gives every file of the name.

1. Pass a list of files for each name to the constructor, to `with()` and to
   `withAdded()`. An empty list throws an exception.
2. Read a list for each name from `getAll()`, `getOnly()` and `getAllExcept()`.
3. Add `getValues()` to your own implementation, and change the types of the other
   methods.

`withAdded()` now appends the files of a name that exists. Version 26 replaced the file.

```ts
// Before
const files = new UploadedFileCollection({ avatar: file });
const avatar = files.getAll().avatar;

// After
const files = new UploadedFileCollection({ avatar: [file] });
const avatar = files.getAll().avatar?.[0];
```

#### `StreamContract` reads and writes bytes

This change affects an application that has its own implementation of `StreamContract`,
that sends content that is not text, or that sends a response itself.

The contract declares `getBytes()` and `writeBytes()`. A `string` holds characters and not
bytes, so the methods of version 26 damage content that is not text, such as an image.

1. Add both methods to your own implementation. `getBytes()` gives a copy of the bytes
   from the position to the end, and moves the position to the end. `writeBytes()` writes
   where `write()` writes, moves the position to the end of the written bytes, and gives
   their number. `getBytes()` throws where `getContents()` throws, and `writeBytes()`
   throws where `write()` throws.

```ts
// Before: the class has no getBytes() and no writeBytes().

// After
class AppStream implements StreamContract {
    // The other methods do not change.

    getBytes(): Uint8Array {
        /* ... */
    }

    writeBytes(bytes: Uint8Array): number {
        /* ... */
    }
}
```

2. Write content that is not text to a response with `writeBytes()`. `write()` still
   damages such content.

```ts
// Before
body.write(image.toString('utf8'));

// After
body.writeBytes(image);
```

3. Send the bytes of the body where your own code sends a response, such as an override of
   `send()` of the request handler.

```ts
// Before
nodeResponse.end(body.getContents());

// After
nodeResponse.end(body.getBytes());
```

#### The query, the parsed body and the cookies hold a list for each name

This change affects an application that reads a repeated name, that builds a
`QueryParamCollection`, a `ParsedBodyParamCollection` or a `CookieParamCollection`, or
that calls `getAll()`, `getOnly()`, `getAllExcept()`, `with()` or `withAdded()` of one.
It also affects an application that calls `CookieFactory.parseCookieHeader()`, or that has
its own implementation of `QueryParamCollectionContract`,
`ParsedBodyParamCollectionContract` or `CookieParamCollectionContract`.

`get()` now gives the first value of a name, and `undefined` for a name that is missing.
Version 26 gave an array for a repeated name of the query or of the parsed body, and the
last value of a repeated cookie.

1. Read a repeated name with the new `getValues()`, which gives every value of the name.
2. Pass a list of strings for each name to the constructor, to `with()` and to
   `withAdded()`. An empty list throws an exception.
3. Read a list for each name from `getAll()`, `getOnly()`, `getAllExcept()` and
   `CookieFactory.parseCookieHeader()`.
4. Name each field that repeats in `getListFields()` of its struct. [A request struct
   refuses a repeated name](#a-request-struct-refuses-a-repeated-name) describes this.
5. Add `getValues()` to your own implementation, and change the types of the other
   methods.

`withAdded()` now appends the values of a name that exists. Version 26 replaced the value.

```ts
// Before
const ids = request.getQueryParams().get('id') as string[];
const query = new QueryParamCollection({ id: '1' });

// After
const ids = request.getQueryParams().getValues('id');
const query = new QueryParamCollection({ id: ['1'] });
```

#### A bare plus sign in a received cookie is a space

This change affects an application that reads a cookie whose value holds a plus sign, when the
value was written without an escape. `Jane+Doe` now reads as `Jane Doe`. In version 26 it
reads as `Jane+Doe`.

A cookie that `Cookie` writes needs no change, because it writes a plus sign as `%2B`. Escape
the value where other code writes the cookie, such as a script in the browser:

```ts
// Before
document.cookie = `token=${token}`;

// After
document.cookie = `token=${encodeURIComponent(token)}`;
```

Warning: nothing reports a missed step. A token in Base64 can hold a plus sign, and it then
does not match.

#### A request struct refuses a repeated name

This change affects an application with a `QueryRequestStruct` or a
`ParsedBodyRequestStruct`, if a client can repeat a name, such as `id=1&id=2`. Version 26
gave an array for such a field, so the client decided the type.

1. Override `getListFields()` in the struct, and return the name of each field that holds a
   list. Read such a field as an array, also for one value.
2. Declare a field of a form with the literal name that the form sends, such as `tags[]`.
   The data holds the field under that name.
3. Expect the status code 400 for any other repeated name. Override `validateOneValue()`
   where the application must accept the request. The field then takes the first value.

```ts
// Before
class SearchRequestStruct extends QueryRequestStruct {
    readonly name = 'search';
    readonly value = null;
}

// After
class SearchRequestStruct extends QueryRequestStruct {
    readonly name = 'search';
    readonly value = null;

    protected override getListFields(): string[] {
        return ['id'];
    }
}
```

#### Parsed JSON gives a collection for a nested value

This change affects an application that reads an object or an array out of the JSON body
of a request, through `getParsedJson()` or through a JSON struct. It also affects an
application that has its own implementation of `ParamCollectionContract`.

1. Read a member of a nested object with `get()` of the nested collection.
2. Read the elements of an array with the new `getValues()`. An object in the array is a
   collection too.
3. Name each field that holds an array in `getListFields()` of its struct. The data then
   holds the elements. Any other field gives a collection for an array.
4. Parse the body of the request where your code stores a nested value or gives it to
   `JSON.stringify()`. The JSON of a collection is not the JSON of the body.
5. Add `getValues()` to your own implementation of `ParamCollectionContract`.
6. Catch `HttpRequestInvalidJsonBodyException` where your code catches the `SyntaxError`
   of a body that is not valid JSON. A body that is not an object or an array throws it
   too, and so does a body that nests more than 512 levels.

```ts
// Before
const user = request.getParsedJson().get('user') as { name: string };
const name = user.name;
const tags = request.getParsedJson().get('tags');

// After
const user = request.getParsedJson().get('user') as ParsedJsonParamCollection;
const name = user.get('name');
const tags = request.getParsedJson().getValues('tags');
```

### Cli

#### The CLI application classes move to `Cli/Application`

This change affects every application that runs commands. Replace each name. A path in the
table starts at `@valkyrjaio/valkyrja/`:

| Version 26                                                | Version 27                                                    |
| :-------------------------------------------------------- | :------------------------------------------------------------ |
| `Application/Data/Contract/CliConfigContract.ts`          | `Cli/Application/Data/Contract/CliConfigContract.ts`          |
| `Application/Data/CliConfig.ts`                           | `Cli/Application/Data/CliConfig.ts`                           |
| `Application/Entry/Cli.ts`, class `Cli`                   | `Cli/Application/Entry/App.ts`, class `App`                   |
| `Application/Provider/CliApplicationComponentProvider.ts` | `Cli/Application/Provider/CliApplicationComponentProvider.ts` |
| `ApplicationServiceId.CliConfigContract`                  | `CliApplicationServiceId.CliConfigContract`                   |

```ts
// Before
import { CliConfig } from '@valkyrjaio/valkyrja/Application/Data/CliConfig.ts';
import { Cli } from '@valkyrjaio/valkyrja/Application/Entry/Cli.ts';

Cli.run(new CliConfig());

// After
import { CliConfig } from '@valkyrjaio/valkyrja/Cli/Application/Data/CliConfig.ts';
import { App } from '@valkyrjaio/valkyrja/Cli/Application/Entry/App.ts';

App.run(new CliConfig());
```

Replace a service id that your code writes as a string.
`Valkyrja.Application.Data.CliConfigContract` is now
`Valkyrja.Cli.Application.Data.CliConfigContract`. Generate the cache again, because the
generated config can name the old id.

`CliApplicationComponentProvider` now names the Event component. An application that lists
it together with `EventComponentProvider` removes the second one.

#### The CLI entry class builds Cli's own application

This change affects an application that overrides `getApplication()` of the CLI entry class,
or whose CLI entry class extends `Application/Entry/Abstract/App.ts` directly. It also
affects code that constructs `Application/Kernel/Valkyrja.ts`, which no longer exists.

1. Extend `Cli/Application/Entry/App.ts` in place of `Application/Entry/Abstract/App.ts`.
   Only the CLI entry class registers `CliConfigContract` and Cli's `ApplicationContract`,
   and the CLI services resolve both.
2. Extend or construct `Cli/Application/Kernel/Valkyrja.ts` in place of
   `Application/Kernel/Valkyrja.ts`.
3. Call the parent in an override of `bindApplication()` or `bindConfig()`.

```ts
// Before
static override getApplication(container: ContainerContract, config: ConfigContract): ApplicationContract {
    return new AppValkyrja(container, config);
}

// After: AppValkyrja extends the class of Cli/Application/Kernel/Valkyrja.ts
static override getApplication(container: ContainerContract, config: ConfigContract): CliApplicationContract {
    return new AppValkyrja(container, config);
}
```

#### Only the CLI entry class registers `CliConfigContract`

This change affects an application whose entry class is not the CLI one, and that resolves
the CLI config by its id. `CliConfig` no longer has a static `id`, and the CLI entry class
registers the config. Register the config in `bindConfig()` of your entry class:

```ts
import { CliApplicationServiceId } from '@valkyrjaio/valkyrja/Cli/Application/Constant/CliApplicationServiceId.ts';

static override bindConfig(config: ConfigContract, container: ContainerContract): void {
    super.bindConfig(config, container);

    container.setSingleton(CliApplicationServiceId.CliConfigContract, config);
}
```

#### `CliConfig` lists no HTTP component

This change affects an application that keeps the default `providers` of `CliConfig`. The
default is now `CliApplicationComponentProvider`, so the `http:list` command is absent. In
version 26 the command was listed, and it failed because no HTTP routing component was
registered.

`CliWithHttpApplicationComponentProvider` alone does not make the command work. It registers
the command and no HTTP component, as in version 26, so `http:list` still fails.

A command of yours that reads HTTP boots the HTTP application. See
[The Cli Application](src/Valkyrja/Cli/Application/README.md#the-component-provider).

#### The route stages of the middleware move to `Cli/Routing/Middleware`

This change affects an application that has middleware for `RouteMatched`,
`RouteNotMatched` or `RouteDispatched`, or that names a handler of one of these
stages. It also affects an application that calls one of their publishers.

1. Replace each name in the table below.
2. Replace a service id that your code writes as a string. The id of each of these
   handlers now starts with `Valkyrja.Cli.Routing.Middleware.Handler`, and it started
   with `Valkyrja.Cli.Middleware.Handler`.
3. Replace a call to `publishRouteMatchedHandler()`, `publishRouteNotMatchedHandler()`
   or `publishRouteDispatchedHandler()` of `CliMiddlewareServiceProvider` with the
   method of the same name of `CliRoutingServiceProvider`.
   `CliMiddlewareServiceProvider` no longer has these methods.
4. Move an entry of `publishers()` that binds your own handler for one of these stages from
   a subclass of `CliMiddlewareServiceProvider` to a subclass of
   `CliRoutingServiceProvider`. An entry that stays in the old subclass gives no error.
   The application then uses the framework's own handler, because
   `CliRoutingServiceProvider` binds it later.
5. Generate the cache again. The generated container data names the service ids and the
   provider that publishes them.

A path in the table starts at `@valkyrjaio/valkyrja/`:

| Version 26                                                          | Version 27                                                                  |
| :------------------------------------------------------------------ | :-------------------------------------------------------------------------- |
| `Cli/Middleware/Contract/RouteMatchedMiddlewareContract.ts`         | `Cli/Routing/Middleware/Contract/RouteMatchedMiddlewareContract.ts`         |
| `Cli/Middleware/Handler/Contract/RouteMatchedHandlerContract.ts`    | `Cli/Routing/Middleware/Handler/Contract/RouteMatchedHandlerContract.ts`    |
| `Cli/Middleware/Handler/RouteMatchedHandler.ts`                     | `Cli/Routing/Middleware/Handler/RouteMatchedHandler.ts`                     |
| `Cli/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts`      | `Cli/Routing/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts`      |
| `Cli/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts` | `Cli/Routing/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts` |
| `Cli/Middleware/Handler/RouteNotMatchedHandler.ts`                  | `Cli/Routing/Middleware/Handler/RouteNotMatchedHandler.ts`                  |
| `Cli/Middleware/Contract/RouteDispatchedMiddlewareContract.ts`      | `Cli/Routing/Middleware/Contract/RouteDispatchedMiddlewareContract.ts`      |
| `Cli/Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts` | `Cli/Routing/Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts` |
| `Cli/Middleware/Handler/RouteDispatchedHandler.ts`                  | `Cli/Routing/Middleware/Handler/RouteDispatchedHandler.ts`                  |
| `CliMiddlewareServiceId.RouteMatchedHandlerContract`                | `CliRoutingServiceId.RouteMatchedHandlerContract`                           |
| `CliMiddlewareServiceId.RouteNotMatchedHandlerContract`             | `CliRoutingServiceId.RouteNotMatchedHandlerContract`                        |
| `CliMiddlewareServiceId.RouteDispatchedHandlerContract`             | `CliRoutingServiceId.RouteDispatchedHandlerContract`                        |

```ts
// Before
import type { RouteMatchedMiddlewareContract } from '@valkyrjaio/valkyrja/Cli/Middleware/Contract/RouteMatchedMiddlewareContract.ts';

// After
import type { RouteMatchedMiddlewareContract } from '@valkyrjaio/valkyrja/Cli/Routing/Middleware/Contract/RouteMatchedMiddlewareContract.ts';
```

#### The codes for a missing input and an unknown user have their `sysexits.h` values

This change affects a script that compares the exit status of a command, and code that writes
one of these two codes as a number. Every other code stays the same.

| Case       | Version 26 | Version 27 |
| :--------- | :--------- | :--------- |
| `NO_INPUT` | 67         | 66         |
| `NO_USER`  | 68         | 67         |

Warning: 67 means a missing input in version 26, and an unknown user in version 27. Change a
script and the application in the same release:

```bash
# Before
bin/app import users.csv
[[ $? -eq 67 ]] && echo 'The file does not exist.'

# After
bin/app import users.csv
[[ $? -eq 66 ]] && echo 'The file does not exist.'
```

#### `RouteCollectionContract.all()` of Cli returns a `Map`

This change affects code that reads every command from the collection, a class that
implements `RouteCollectionContract` of `Cli/Routing`, and a subclass of `RouteCollection`
that reads `this.routes`, which is now a `Map` too. A command with the name of an object
member, such as `constructor`, no longer resolves when no route has that name.

Read the routes from the `Map`:

```ts
// Before
const names = Object.keys(collection.all());
const route = collection.all()['users:import'];

// After
const names = [...collection.all().keys()];
const route = collection.all().get('users:import');
```

#### `PlainOutput` keeps angle brackets

This change affects an application that gives a message with tags to `PlainOutput`. The output
now writes the text as it is. In version 26 it removes every `<tag>`, and it also removes text
such as `<name>` in a usage line.

Remove the tags from the text of the message:

```ts
// Before
new PlainOutput().writeMessage(new Message('<b>Done</b>'));

// After
new PlainOutput().writeMessage(new Message('Done'));
```

#### `StreamOutput` throws for a closed stream

This change affects an application that gives a closed or an ended stream to `StreamOutput`.
The write now throws `CliInteractionUnwritableStreamException`. In version 26 the output
reports no failure, and the text is lost.

Keep the stream open until the output has written its messages:

```ts
// Before
stream.end();
output.withStream(stream).writeMessages();

// After
output.withStream(stream).writeMessages();
stream.end();
```

### Event

#### `setListenersForEvent()` replaces the listeners of the event

This change affects an application that calls `setListenersForEvent()` or `setListenersForEventById()` for an
event that holds listeners already. Each method now removes the listeners of the event
before it registers the new ones. In version 26 it keeps them.

Call `addListener()` for each listener to keep the ones that are there:

```ts
// Before
collection.setListenersForEventById(eventId, listener);

// After
collection.addListener(listener.withEventId(eventId));
```

Give a listener a name of its own for each event. When two events share a listener
by name and you replace the listeners of one event, the other event no longer runs the old
listener.

#### `dispatchById()` rejects an event with another id

This change affects an application that binds an event id, or an alias, to an event whose `getEventId()` returns
another id.
`dispatchById()` and `dispatchByIdIfHasListeners()` now throw `EventInvalidEventException`. In version 26
`dispatchById()` runs the listeners of the other event.

Bind the id that the event returns, and dispatch by that id:

```ts
// Before
container.bind('app.user.created', () => new UserRegistered());
dispatcher.dispatchById('app.user.created');

// After
container.bind('app.user.registered', () => new UserRegistered());
dispatcher.dispatchById('app.user.registered');
```

### Validation

#### The `Email` rule moves to the rules for text

This change affects an application that uses the `Email` rule. Replace the path:

| Version 26                                         | Version 27                                             |
| :------------------------------------------------- | :----------------------------------------------------- |
| `@valkyrjaio/valkyrja/Validation/Rule/Is/Email.ts` | `@valkyrjaio/valkyrja/Validation/Rule/String/Email.ts` |

```ts
// Before
import { Email } from '@valkyrjaio/valkyrja/Validation/Rule/Is/Email.ts';

// After
import { Email } from '@valkyrjaio/valkyrja/Validation/Rule/String/Email.ts';
```

#### `validateRules()` of the validator is now `isValid()`

This change affects an application that calls `validateRules()` on a validator, or
that has its own implementation of `ValidatorContract`. It also affects a class that
extends `Validator` and overrides the method.

Rename each call and each method:

```ts
// Before
if (!validator.validateRules()) {
    return validator.getErrorMessages();
}

// After
if (!validator.isValid()) {
    return validator.getErrorMessages();
}
```

Warning: an override with the old name never runs. TypeScript reports it only when
the method has the `override` modifier.

#### The validator no longer hides an unexpected error

The validator dropped every error that was not a `ValidationRuleFailureException`.
It then ignored the rule that threw the error, and it reported the value as valid
when no other rule failed. `isValid()` of the validator now throws such an error to
its caller.

This change affects an application that gives `Regex` a pattern that JavaScript
cannot read. Correct the pattern, because the `SyntaxError` of the rule now
reaches the caller. The error occurs only for a subject that is text and not empty,
so test each pattern with such a value.

It also affects an application with a rule of its own that can throw another error.
Where the error has another cause than the subject, catch it around the call to
`isValid()` of the validator. Make the rule return `false` for a subject that it
cannot check:

```ts
// Before
isValid(): boolean {
    return (this.subject as string).length >= 12;
}

// After
isValid(): boolean {
    return typeof this.subject === 'string' && this.subject.length >= 12;
}
```

#### Every `isValid()` call of the validator starts with no failures

This change affects an application that calls `isValid()` more than one time on one
validator, and expects the last answer or the messages to cover every call.

Read the answer and the messages after each call:

```ts
// Before
validator.setRules(accountRules);
validator.validateRules();
validator.setRules(addressRules);

const isValid = validator.validateRules();

// After
validator.setRules(accountRules);

let isValid = validator.isValid();

validator.setRules(addressRules);

isValid = validator.isValid() && isValid;
```

Warning: nothing reports a missed step. The last call returns `true` for valid rules,
although an earlier call failed.

#### The `IsNumeric` rule accepts decimal numbers only

This change affects an application that uses the `IsNumeric` rule. The rule now fails
`NaN`, empty text, blank text, and text that is hexadecimal, binary, octal, or
`'Infinity'`. It also fails a number with a no-break space or another Unicode space
around it.

Where a field is optional, add the rule only when the field holds a value:

```ts
// Before
const rules = [new IsNumeric(age, 'Enter a number.')];

// After
const rules = age === '' ? [] : [new IsNumeric(age, 'Enter a number.')];
```

Where another number form is correct input, check it with a rule of your own:

```ts
// Before
new IsNumeric(value, 'Enter a color number.');

// After
new ColorNumber(value, 'Enter a color number.');
```

```ts
export class ColorNumber extends Rule {
    isValid(): boolean {
        return typeof this.subject === 'string' && /^0x[0-9a-f]{6}$/i.test(this.subject);
    }
}
```
