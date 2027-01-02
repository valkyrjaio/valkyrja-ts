# HTTP

## Introduction

The Http component serves an HTTP request. It builds a request object from the
Node request, matches a route, runs the route's handler, and writes the
response to the Node response.

The component holds seven sub-components:

| Sub-component | Holds                                                                         |
| :------------ | :---------------------------------------------------------------------------- |
| `Message`     | The request, the response, the URI, the headers, and the streams              |
| `Routing`     | The routes, the matcher, the router, the URL generator, and the route stages  |
| `Middleware`  | The other middleware stages and their handlers                                |
| `Server`      | The request handler and the built-in middleware                               |
| `Struct`      | The typed request and response shapes                                         |
| `Client`      | The outgoing client contract                                                  |
| `Application` | The HTTP application, its config, its component provider and its entry points |

## Configuration and entry point

`App.run()` boots the application for each request, and `NodeApp.run()` boots once:

```ts
import { HttpConfig } from '@valkyrjaio/valkyrja/Http/Application/Data/HttpConfig.ts';
import { App } from '@valkyrjaio/valkyrja/Http/Application/Entry/App.ts';

App.run(new HttpConfig(), 3000);
```

`HttpConfig` carries one middleware list for each stage, and the largest request body in
bytes. See [The Http Application](./Application/README.md) for the config, the entry
classes, and the child application of each request.

## The request handler

`RequestHandler` runs one request:

```ts
run(request: ServerRequestContract, nodeResponse: ServerResponse): void {
    let response = this.handle(request);

    response = this.sendingResponseHandler.sendingResponse(this.getDispatchedRequest(request), response);
    this.container.setSingleton(Response.name, response);
    this.send(response, nodeResponse);
    this.terminate(request, response);
}
```

| Method        | Does                                                         |
| :------------ | :----------------------------------------------------------- |
| `handle()`    | Run the middleware and the router, and catch every throwable |
| `send()`      | Write the status, the headers, and the body to Node          |
| `terminate()` | Run the `ResponseSent` stage                                 |
| `run()`       | Call each of the three, in order                             |

`send()` gives each header to `sendHeader()`, which writes the lines of
`getHeaderLines()`. A header is one line, but each cookie gets a line of its
own, because a browser does not split a `Set-Cookie` line. Override one of the
two to change what a header sends.

`handle()` registers the request under
`HttpMessageServiceId.ServerRequestContract`, so a route handler resolves it
from the container. A `RequestReceived` middleware can return another request.
Every later stage receives that request.

Note that the handler registers the response under `Response.name`, and this
port declares no binding key constant for the response.

Warning: `getResponseFromThrowable()` rethrows when the handler is in debug
mode. A debug server therefore returns no response for a throwable. The
constructor takes the debug flag, and `HttpServerServiceProvider` reads it from
the application.

A middleware of the `ThrowableCaught` stage can itself throw. `handle()` then
returns the error response that it built before the stage ran. It does not report
the second throwable, so catch and report a failure inside the middleware when
you need a record of it.

## Routing

### The route

`RouteContract` holds the path, the name, the request methods, the handler, the
middleware for five stages, and the two structs:

```ts
getHandler(): (container: ContainerContract, route: RouteContract) => ResponseContract;
```

Every `with…()` method returns a copy.

**HTTP route middleware are constructor references, and not binding keys:**

```ts
getRouteMatchedMiddleware(): Array<new (...args: unknown[]) => RouteMatchedMiddlewareContract>;
```

Note that [Cli](../Cli/README.md) spells the same field as `string[]`, and it
holds a binding key. The two components differ here.

### Route providers

A route provider names its controller classes and returns its pre-built routes:

```ts
export interface HttpRouteProviderContract {
    getControllerClasses(): Array<new (...args: unknown[]) => unknown>;
    getRoutes(): Array<RouteContract | DynamicRouteContract>;
}
```

The application returns each provider from `getHttpProviders()`.

### Decorator registration

`@Route` declares a route on a controller method. `RouteOptions` takes the
path, the name, the handler, the request methods, the middleware, the two
structs, and the path parameters.

**Warning: never name a class directly in a decorator argument. Thunk it.** A
decorator argument is evaluated at class-definition time, so a direct reference
throws `ReferenceError: Cannot access 'X' before initialization` on a circular
import, or where a class names itself:

```ts
// Wrong — the argument dereferences a binding that may still be initializing.
@Handler([HomeController, 'index'])

// Right — the thunk captures the binding without reading it.
@Handler([() => HomeController, 'index'])
```

`@Path`, `@Name`, `@Middleware`, `@RequestMethod`, `@RequestStruct`,
`@ResponseStruct`, and `@Handler` each set one field.

### The per-method decorators

`Routing/Attribute/Route/RequestMethod/` exports ten more decorators. Each one
is a thin wrapper around `@RequestMethod`:

| Decorator  | Adds                                            |
| :--------- | :---------------------------------------------- |
| `@Get`     | `GET`                                           |
| `@Head`    | `HEAD`                                          |
| `@Post`    | `POST`                                          |
| `@Put`     | `PUT`                                           |
| `@Delete`  | `DELETE`                                        |
| `@Connect` | `CONNECT`                                       |
| `@Options` | `OPTIONS`                                       |
| `@Patch`   | `PATCH`                                         |
| `@Trace`   | `TRACE`                                         |
| `@Any`     | Every method that `allRequestMethods()` returns |

```ts
export function Get() {
    return RequestMethod(RequestMethodEnum.GET);
}
```

Note that each decorator **adds** a method, and none of them replaces the list.
`@RequestMethod` pushes onto `addedRequestMethods`, so two decorators on one
method give the route both.

Note that `@Any()` adds the nine real methods, and it does not add the `ANY`
case. `allRequestMethods()` omits `ANY`.

### Dynamic routes

A path that holds a `{parameter}` placeholder is a dynamic route. `@Route` and
`@DynamicRoute` both accept the `parameters` option, and both promote such a
path on their own. `@DynamicRoute` states the intent, and it adds no behavior:

```ts
export type DynamicRouteOptions<THandler = unknown> = RouteOptions<THandler>;
```

A parameter carries a name, a regex, an optional cast, and three more fields:

```ts
export interface ParameterOptions {
    name: string;
    regex: string;
    cast?: Cast | null;
    isOptional?: boolean;
    shouldCapture?: boolean;
    default?: unknown;
}
```

TC39 Stage-3 declares no parameter decorator, so the parameters sit in the
route options. PHP writes each one as its own `#[Parameter]`.

A handler receives a `RouteContract`, and only a dynamic route has parameters. A handler of
a dynamic route therefore casts the route, and reads a parameter by its name:

```ts
static showUser(container: ContainerContract, route: RouteContract): ResponseContract {
    const id = (route as DynamicRouteContract).getParameter('id').getValue();

    return new TextResponse(`User ${String(id)}`);
}
```

`hasParameter()` says whether the route has a parameter with a name.
`getParameter()` throws `HttpRoutingInvalidRouteParameterException` when the route has no
parameter with the name.

### Matching

`Matcher.match()` normalizes the path, tries the static routes, and then tries
the dynamic ones:

```ts
match(path: string, requestMethod: RequestMethod): RouteContract | null {
    const normalizedPath = '/' + path.replace(/^\/+|\/+$/g, '');
    const route = this.matchStatic(normalizedPath, requestMethod);

    return route ?? this.matchDynamic(normalizedPath, requestMethod);
}
```

A dynamic route with a placeholder matches through its pattern only. A request for the literal path
`/users/{id}` therefore gets a 404 when `id` must be a number.

**A stored regex is a native anchored pattern.** `Regex.START` is `^` and
`Regex.END` is `$`, with no delimiter. `Matcher` builds the pattern with
`new RegExp(regex)`, and a `RegExp` from a string takes no delimiter. The PHP
reference stores a PCRE-delimited `/^…$/`, and that form never matches here.

A dynamic match reads the named capture groups, and it falls back to each
parameter's default:

```ts
const match = namedGroups[name] ?? parameter.getDefault();
```

Warning: `processArguments()` throws `HttpRoutingInvalidRoutePathException` when
a dynamic route declares no parameter.

Warning: an unbound cast type raises `ContainerInvalidReferenceException` out of
`match()`, and out of `matchDynamic()`. The matcher resolves `cast.type` through
the container for a parameter that carries a cast. Bind that key with `bind`.
See [Type](../Type/README.md) for casting.

### The router

`Router.dispatch()` matches, then dispatches:

```ts
protected attemptToMatchRoute(request: ServerRequestContract): RouteContract | ResponseContract {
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
```

A 405 comes back when the path matches under `ANY` but not under the request's
own method. The 405 carries an `Allow` header that lists each request method
the path matches. A 404 comes back when the path matches nothing.

The router adds no header to a response that a `RouteNotMatched` middleware
returns, so set the `Allow` header on a response that replaces a 405.

`routeMatched()` appends the route's middleware onto each stage handler before
the route runs. It also registers the route in the container under
`HttpRoutingServiceId.RouteContract`.

### URL generation

`UrlContract` declares one method:

```ts
export interface UrlContract {
    getUrl(name: string, data: Record<string, string | number>): string;
}
```

## Requests

| Class               | Is                                       |
| :------------------ | :--------------------------------------- |
| `Request`           | The base request                         |
| `ServerRequest`     | A request with the server data           |
| `JsonServerRequest` | A server request that parses a JSON body |

`RequestFactory` builds one from a Node request:

```ts
const body = await RequestBodyFactory.fromNodeRequest(nodeRequest, config.requestBodyLimit);
const parsedBody = await RequestBodyFactory.getParsed(nodeRequest.headers['content-type'] ?? '', body);

const request = RequestFactory.fromNodeRequest(nodeRequest, body, parsedBody);
const jsonRequest = RequestFactory.jsonFromNodeRequest(nodeRequest, body, parsedBody);
```

`RequestBodyFactory` reads the bytes of the body. It throws
`HttpRequestBodyTooLargeException` for a body above the limit, and
`HttpRequestIncompleteBodyException` where the client breaks off.

`getParsed()` gives the form and the files of an `application/x-www-form-urlencoded` or a
`multipart/form-data` body, and nothing for each other media type. It throws
`HttpRequestInvalidFormBodyException` for a multipart body that it cannot parse. A file
input that the user left empty gives no file.

The factory joins a repeated header with `', '`, reads the scheme from the
socket's `encrypted` flag, parses the cookie header, and reads the query from
the parsed `Uri`. It takes the host and the port from the target of a `CONNECT` request. It
throws `HttpMessageInvalidProtocolVersionException` for an HTTP version that does not exist,
such as `2.1`.

A cookie value reads `%20` and a bare plus sign as a space, and `%2B` as a plus sign.

The query, the parsed body, and the cookies map each name to the list of its
values, because a name can repeat. A name is a literal string, so `filter[tag]`
is one name:

```ts
// ?id=42&id=43&filter[tag]=a
const query = request.getQueryParams();

query.get('id'); // '42'
query.getValues('id'); // ['42', '43']
query.get('filter[tag]'); // 'a'
query.withAdded({ id: ['44'] }).getValues('id'); // ['42', '43', '44']
```

`get()` returns `undefined` for a missing name, and `getValues()` returns an
empty list. [Structs](#structs) says how a struct reads a repeated name.

The server parameters, the attributes, and the parsed JSON hold one value for
each name. Parsed JSON keeps its tree: `get()` returns a nested collection for an
object or an array, and `getValues()` returns the elements of an array:

```ts
// {"user": {"name": "a"}, "ids": [1, 2]}
const json = request.getParsedJson();

(json.get('user') as ParsedJsonParamCollection).get('name'); // 'a'
json.getValues('ids'); // [1, 2]
```

A JSON body throws `HttpRequestInvalidJsonBodyException` when it is not valid JSON,
when it is not an object or an array, and when it nests more than 512 levels.

A client can send the full address in the request line, as in
`GET http://example.com/users`. The uri of the request then takes its host from
that address, and the same host replaces the `Host` header of the request. The uri
keeps the scheme of the connection, and it holds no user information of the address.
An address without a host throws `HttpUriInvalidFromStringException`:

```ts
// GET http://shop.example/cart
// Host: other.example
request.getUri().getHost(); // 'shop.example'
request.getHeaders().getHeaderLine('Host'); // 'shop.example'
```

A host that is not a name or an IP literal with an optional port throws the same
exception, for example a `Host` header such as `a b`, `a/b` or `user@a`. An empty
`Host` header counts as a missing one, and the host is then `localhost`.

A target that is no path, no full address, and no host of a `CONNECT` request becomes
the path of the uri. For `OPTIONS *`, the path is `*` and the host is that of the `Host`
header.

Warning: the factory does not resolve a dot segment, so the path of `/a/../b` is
`/a/../b`. A backslash does not become a slash, so the path of `/a\b` is `/a%5Cb`.

Warning: the factory throws `HttpRequestInvalidMethodException` for a request
method that `RequestMethod` does not hold, and for `ANY`, which stands for each
method in a lookup. A method is case-sensitive, so `get` is not `GET`.

`RequestMethod` holds `GET`, `HEAD`, `POST`, `PUT`, `DELETE`, `CONNECT`,
`OPTIONS`, `TRACE`, `PATCH`, and `ANY`. `allRequestMethods()` returns the nine
real methods, and it omits `ANY`. `requestMethodFrom()` returns the method that a
value names.

Warning: `requestMethodFrom()` throws `HttpRequestInvalidMethodException` for an
unknown value.

`RequestFactory` also builds a request from the server variables that a CGI server or
a proxy gives:

```ts
const server: Record<string, string> = {
    REQUEST_METHOD: 'GET',
    REQUEST_URI: '/users',
    HTTP_HOST: 'example.com',
};

const request = RequestFactory.fromGlobals(server, body, parsedBody);
const jsonRequest = RequestFactory.jsonFromGlobals(server, body, parsedBody);
```

Each `HTTP_*` variable becomes a header, and so do `CONTENT_TYPE`, `CONTENT_LENGTH` and
`CONTENT_MD5`. A missing method is `GET`, and a missing protocol is `1.1`. A protocol
that is not known throws `HttpMessageInvalidProtocolVersionException`.

`fromGlobals()` does not parse a form. Parse the body first, and pass the result:

```ts
const parsedBody = await RequestBodyFactory.getParsed(server.CONTENT_TYPE ?? '', body);
```

`MarshalUriFactory` builds the uri from the server variables that a CGI server
or a proxy gives, and from the headers:

```ts
const headers = { host: new Header('Host', 'example.com:8080') };
const uri = MarshalUriFactory.marshalUriFromServer({ REQUEST_URI: '/users', QUERY_STRING: 'page=2' }, headers);

uri.toString(); // 'http://example.com:8080/users?page=2'
```

The host of a full address in `REQUEST_URI` wins over the `Host` header. The `Host`
header wins over `SERVER_NAME` and `SERVER_PORT`, and a `Host` header that
is not valid throws, as above. The scheme is `https` when `HTTPS` is set to any value
but `off`, or when the `X-Forwarded-Proto` header is `https`.

Warning: the factory trusts three headers that a client can send. `X-Forwarded-Proto`
sets the scheme, and `X-Rewrite-Url` and `X-Original-Url` replace the path. Remove them
in the server in front of the application, unless that server sets them itself.

The `Message` sub-component also holds the `Uri`, the `Header` collection, the
`Stream` classes, the `Param` collections, and the uploaded `File` classes.

Where `getContents` returns text that holds characters and not bytes, the contract also
has `getBytes` and `writeBytes`, which use the byte type of the language. Call them for a
body that is not text, such as an image:

```ts
const body = new Stream();
body.writeBytes(image);
body.rewind();

const bytes = body.getBytes();
```

Warning: in such a port, `getContents`, `read` and the string form of the stream
damage a body that is not text. `read` can also split a character, because it counts
bytes.

The uploaded files map each name to the list of its files, because a form can send
several files with one name:

```ts
// <input type="file" name="docs[]" multiple>
const files = request.getUploadedFiles();

files.get('docs[]'); // the first file
files.getValues('docs[]'); // every file, in order
```

`get()` throws `UploadedFileInvalidKeyException` for a name with no file, so call
`has()` first when a file is optional.

## Responses

| Class              | Body                |
| :----------------- | :------------------ |
| `Response`         | The base response   |
| `TextResponse`     | Plain text          |
| `HtmlResponse`     | HTML                |
| `JsonResponse`     | JSON                |
| `XmlResponse`      | XML                 |
| `EmptyResponse`    | Nothing             |
| `RedirectResponse` | A `Location` header |

`ResponseFactoryContract` declares five methods, and they build four of the
classes above. `createJsonResponse()` and `createJsonpResponse()` both return a
`JsonResponseContract`. `HtmlResponse`, `XmlResponse`, and `EmptyResponse` have
no factory method, so a caller constructs each one directly:

```ts
export interface ResponseFactoryContract {
    createResponse(
        content?: string | null,
        statusCode?: StatusCode | null,
        headers?: HeaderCollectionContract | null,
    ): ResponseContract;
    createTextResponse(
        content?: string | null,
        statusCode?: StatusCode | null,
        headers?: HeaderCollectionContract | null,
    ): TextResponseContract;
    createJsonResponse(
        data?: Record<string, unknown> | null,
        statusCode?: StatusCode | null,
        headers?: HeaderCollectionContract | null,
    ): JsonResponseContract;
    createJsonpResponse(
        callback: string,
        data?: Record<string, unknown> | null,
        statusCode?: StatusCode | null,
        headers?: HeaderCollectionContract | null,
    ): JsonResponseContract;
    createRedirectResponse(
        uri?: string | null,
        statusCode?: StatusCode | null,
        headers?: HeaderCollectionContract | null,
    ): RedirectResponseContract;
}
```

`StatusCode` and `StatusText` hold the status codes and their reason phrases.
The status class functions follow RFC 9110: `statusCodeIsRedirect` covers
3xx, `statusCodeIsClientError` covers 4xx, `statusCodeIsServerError` covers
5xx, and `statusCodeIsError` covers 4xx and 5xx together.
`ProtocolVersion`, `Scheme`, and `SameSite` hold the other message enums.
`protocolVersionFrom()` returns the version that a value names.

Warning: `protocolVersionFrom()` throws
`HttpMessageInvalidProtocolVersionException` for an unknown value.

## Structs

A struct declares the shape of a request or a response. `StructContract` is the
root. The request structs are abstract:

| Class                     | Reads            |
| :------------------------ | :--------------- |
| `RequestStruct`           | The base         |
| `QueryRequestStruct`      | The query string |
| `ParsedBodyRequestStruct` | The parsed body  |
| `JsonRequestStruct`       | The JSON body    |

`ResponseStruct` is the response base. A route carries one of each, and
`hasRequestStruct()` and `hasResponseStruct()` report whether it does.

Warning: `getRequestStruct()` throws `HttpRoutingNoRequestStructException` when
the route carries none. `getResponseStruct()` throws
`HttpRoutingNoResponseStructException`.

Warning: `JsonRequestStruct` throws
`HttpStructJsonServerRequestExpectedException` for a request that is not a
`JsonServerRequest`.

### A field that holds a list

A field takes one value by default. Override `getListFields()` to name each field
that holds a list. A client then cannot decide whether your code gets a string or
an array:

```ts
class SearchRequestStruct extends QueryRequestStruct {
    readonly name = 'search';
    readonly value = null;

    constructor() {
        super(['term', 'id', 'tags[]']);
    }

    protected override getListFields(): string[] {
        return ['id', 'tags[]'];
    }
}

// ?term=a&id=42&id=43&tags[]=red
new SearchRequestStruct().getDataFromRequest(request);
// { term: 'a', id: ['42', '43'], 'tags[]': ['red'] }
```

A list field gives an array for one value too. In a JSON request it takes the
elements of the array. The data leaves out a field that the request does not hold.
Declare a field with the literal name that a form sends, such as `tags[]`. The
brackets alone do not declare a list.

**A struct refuses a query or a form that repeats any other field.** In the
example, `?term=a&term=b` throws `HttpStructRepeatedFieldException`, and the client
gets a 400. To accept such a request, override `validateOneValue()`. The field then
takes the first value:

```ts
protected override validateOneValue(): void {}
```

`JsonRequestStruct` makes no such check, because a name has one value there. That
value can be an array, so check its type in your own code.

## The middleware pipeline

These stages run in one request. Each stage has a middleware contract and a
handler contract. `Routing/Middleware` holds `RouteMatched`, `RouteNotMatched` and
`RouteDispatched`, and `Middleware` holds the others:

| Stage             | Middleware method   | Returns                                    |
| :---------------- | :------------------ | :----------------------------------------- |
| `RequestReceived` | `requestReceived()` | A request, or a response that ends the run |
| `RouteMatched`    | `routeMatched()`    | A route, or a response that ends the run   |
| `RouteNotMatched` | `routeNotMatched()` | A response                                 |
| `RouteDispatched` | `routeDispatched()` | A response                                 |
| `ThrowableCaught` | `throwableCaught()` | A response                                 |
| `SendingResponse` | `sendingResponse()` | A response                                 |
| `ResponseSent`    | `responseSent()`    | Nothing                                    |

`RequestReceived` and `RouteMatched` short-circuit. A middleware that returns a
response ends the run, and the router never dispatches the route.

**Middleware is appended, never deduplicated.** A middleware that is registered
twice runs twice. A duplicate is the application's own error, and the framework
does not correct it.

### The built-in middleware

| Class                             | Stage             | Does                                    |
| :-------------------------------- | :---------------- | :-------------------------------------- |
| `LogThrowableCaughtMiddleware`    | `ThrowableCaught` | Log the throwable with the request path |
| `NoCacheResponseMiddleware`       | `SendingResponse` | Set the no-cache headers                |
| `ResponseStructMiddleware`        | `RouteMatched`    | Apply the route's response struct       |
| `RedirectTrailingSlashMiddleware` | `RequestReceived` | Redirect a path with a trailing slash   |

Note that no provider publishes these four. The application registers the one
it wants. `LogThrowableCaughtMiddleware` takes a logger, see
[Log](../Log/README.md).

**This port has no response caching.** The PHP reference caches a response
through a dedicated middleware and store. This port ships
`NoCacheResponseMiddleware` only.

### Registering middleware

Register globally through the `HttpConfig` lists, which hold binding keys.
Register for one route through the route, which holds constructor references:

```ts
route.withAddedRouteMatchedMiddleware(AuthMiddleware);
```

## HttpResponseException

`HttpResponseException` carries a status code, headers, and an optional
response:

```ts
constructor(
    statusCode: StatusCode | null = null,
    message: string | null = null,
    headers: HeaderCollectionContract | null = null,
    response: ResponseContract | null = null,
)
```

The constructor resolves the status code from the argument, then from the
response, and then falls back to `INTERNAL_SERVER_ERROR`. It also rewrites the
response's status code to match.

`RequestHandler` reads the exception's response, and it builds a default
response when the exception carries none.

`HttpNotFoundResponseException` and `HttpRedirectResponseException` are the two
specific forms.

## The HTTP client

`ClientContract` declares one method:

```ts
export interface ClientContract {
    sendRequest(request: RequestContract): ResponseContract;
}
```

**This port ships no client that makes a request.** Two implementations exist,
and neither one opens a socket:

| Class        | Does                                                      |
| :----------- | :-------------------------------------------------------- |
| `NullClient` | Return an `EmptyResponse`                                 |
| `LogClient`  | Log the request at `info`, then return an `EmptyResponse` |

An application that must make a request implements `ClientContract` itself.

**This port declares no PSR compatibility.** PSR-7 and PSR-18 are PHP
standards.

## Request lifecycle

1. The entry point builds a `ServerRequest` from the Node request.
2. The request handler registers the request in the container.
3. The `RequestReceived` stage runs. A response here ends the run.
4. The matcher normalizes the path, then tries the static and dynamic routes.
5. A miss runs the `RouteNotMatched` stage with a 404 or a 405.
6. A match appends the route's middleware, then runs the `RouteMatched` stage.
7. The router registers the route and calls the handler.
8. The `RouteDispatched` stage runs over the handler's response.
9. A throwable at any point runs the `ThrowableCaught` stage.
10. The `SendingResponse` stage runs, and the handler writes to Node.
11. The `ResponseSent` stage runs.

## Container bindings

| Id                                             | Holds                                    |
| :--------------------------------------------- | :--------------------------------------- |
| `HttpServerServiceId.RequestHandlerContract`   | A `RequestHandler`                       |
| `HttpMessageServiceId.ServerRequestContract`   | The current request                      |
| `HttpMessageServiceId.ResponseFactoryContract` | A `ResponseFactory`                      |
| `HttpRoutingServiceId.RouterContract`          | A `Router`                               |
| `HttpRoutingServiceId.RouteCollectionContract` | A `RouteCollection`                      |
| `HttpRoutingServiceId.RouteCollectorContract`  | An `AttributeRouteCollector`             |
| `HttpRoutingServiceId.MatcherContract`         | A `Matcher`                              |
| `HttpRoutingServiceId.ProcessorContract`       | A `Processor`                            |
| `HttpRoutingServiceId.UrlContract`             | A `Url`                                  |
| `HttpRoutingServiceId.RoutingResponseFactory`  | The routing response factory             |
| `HttpRoutingServiceId.HttpRoutingData`         | The collection's `HttpRoutingData`       |
| `HttpRoutingServiceId.Route*HandlerContract`   | One handler for each of the route stages |
| `HttpMiddlewareServiceId.*HandlerContract`     | One handler for each of the other stages |

Note that `HttpServerServiceId.ExceptionResponseHandlerContract` is declared,
and no provider publishes it. `HttpRoutingServiceId.ListCommand` names the CLI
command that lists the routes, and `HttpRoutingCliRouteProvider` builds that
command instead of publishing it.

Like the Event and CLI components, the route collection publisher takes one of
two paths. In debug mode it walks every route provider and builds the data
again. Outside debug mode it loads the cached `HttpRoutingData`.

The routing CLI provider registers a `list` command for the routes. See
[Cli](../Cli/README.md).

## Exceptions

Each sub-component except `Application` ships an abstract `…RuntimeException`
and an abstract `…InvalidArgumentException`. `Client`, `Middleware`, `Server`, and the `Http`
root ship those two and no concrete exception. The rest add their own:

| Sub-component      | Concrete exceptions cover                                                                              |
| :----------------- | :----------------------------------------------------------------------------------------------------- |
| `Message`          | The three response exceptions above, an invalid param, and an invalid protocol version                 |
| `Message/Header`   | An invalid name, an invalid value, and an unsupported call                                             |
| `Message/Request`  | An invalid method, request target, JSON body, or form body, and a body that is too large or incomplete |
| `Message/Response` | An invalid JSON callback and an invalid redirect status                                                |
| `Message/Stream`   | A read, a seek, a tell, and a write failure                                                            |
| `Message/Uri`      | An invalid path, port, or query                                                                        |
| `Message/File`     | Every uploaded file failure                                                                            |
| `Routing`          | An invalid path, regex, parameter, or route name                                                       |
| `Struct`           | The JSON request expectation, and a repeated field                                                     |

`HttpResponseException`, `HttpNotFoundResponseException`, and
`HttpRedirectResponseException` sit at the `Message` root, and not under
`Message/Response`.

Warning: `HttpRequestInvalidJsonCallbackException` and
`HttpRequestInvalidRedirectStatusCodeException` carry the `HttpRequest` prefix,
and both live under `Message/Response`. Read the prefix as part of the name, and
not as the directory.

See [Throwable](../Throwable/README.md) for the hierarchy.
