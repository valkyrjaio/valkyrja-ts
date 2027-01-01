# The Application

## Introduction

The Application component holds what the application of every protocol shares: the
boot sequence, the base config, and the provider tree. An entry class takes a config
object, builds the container, registers every provider, and hands control to a
protocol handler.

Http and Cli each have an application of their own, which builds on this component. See
[The Http Application](../Http/Application/README.md) and
[The Cli Application](../Cli/Application/README.md) for the config, the component provider
and the entry classes of each one.

The application holds no service itself. It holds the config, the container, and
the provider tree. See [Container](../Container/README.md) for the container.

## Entry points

| Class                                 | Runtime                                         |
| :------------------------------------ | :---------------------------------------------- |
| `Application/Entry/Abstract/App`      | The abstract base that every entry class shares |
| `Cli/Application/Entry/App`           | A command-line process                          |
| `Http/Application/Entry/App`          | Node `http`, one boot per request               |
| `Http/Application/Entry/Node/NodeApp` | Node `http`, one boot at startup                |

`start()` and `app()` need an entry class that declares `getApplication()`, which builds the
application of its protocol. The abstract base does not declare it, so the compiler rejects
`start()` on a class without one.

### Customizing an entry class

Every method on an entry class is `static`, and a subclass overrides the one it needs:

```ts
import { App } from '@valkyrjaio/valkyrja/Http/Application/Entry/App.ts';

export class AppHttp extends App {
    static override getThrowableHandler(): ThrowableHandlerContract {
        return new AppThrowableHandler();
    }
}
```

## Configuration

The application config is a class, and not a file. `ConfigContract` declares the
base properties:

```ts
export interface ConfigContract {
    readonly namespace: string;
    readonly dir: string;
    readonly version: string;
    readonly environment: string;
    readonly debugMode: boolean;
    readonly timezone: string;
    readonly key: string;
    readonly dataPath: string;
    readonly dataNamespace: string;
    readonly providers: ComponentProviderContract[];
    readonly callbacks: ((app: ApplicationContract) => void)[];
}
```

### Base properties

| Property        | Default                   | Holds                                       |
| :-------------- | :------------------------ | :------------------------------------------ |
| `namespace`     | `'App'`                   | The application's own namespace             |
| `dir`           | `process.cwd()`           | The base directory                          |
| `version`       | `ApplicationInfo.VERSION` | The framework version                       |
| `environment`   | `'production'`            | The environment name                        |
| `debugMode`     | `false`                   | Rebuild the data, and enable the handler    |
| `timezone`      | `'UTC'`                   | The default timezone, which `start()` sets  |
| `key`           | `''`                      | The application key, which has no default   |
| `dataPath`      | `'App/Provider/Data'`     | Where the generated data lives              |
| `dataNamespace` | `'App/Provider/Data'`     | The namespace of the generated data         |
| `providers`     | One component provider    | The root of the provider tree               |
| `callbacks`     | `[]`                      | Functions the application runs at bootstrap |

Warning: `key` has no default. A default key is a published key, because every installation
of the framework carries the same one. Set `key` to a secret of your own where the
application uses it.

### The config classes

| Class                              | Implements           | Default root provider              |
| :--------------------------------- | :------------------- | :--------------------------------- |
| `Application/Data/Config`          | `ConfigContract`     | `ApplicationComponentProvider`     |
| `Cli/Application/Data/CliConfig`   | `CliConfigContract`  | `CliApplicationComponentProvider`  |
| `Http/Application/Data/HttpConfig` | `HttpConfigContract` | `HttpApplicationComponentProvider` |

`HttpConfig` and `CliConfig` each add the middleware lists for their protocol.
Each list holds binding keys, and not classes. See
[The Http Application](../Http/Application/README.md#configuration) and
[The Cli Application](../Cli/Application/README.md#configuration) for the lists.

### Your own config class

Extend a config class, or implement the contract:

```ts
export class AppConfig extends HttpConfig {
    constructor() {
        super('App', process.cwd(), ApplicationInfo.VERSION, 'local', true);
    }
}
```

A config class can carry a `static readonly id`. `bindConfig()` of the entry class reads
that property and registers the config under it as well:

```ts
export class AppConfig extends HttpConfig {
    static readonly id = AppServiceId.Config;
}
```

`HttpConfig` and `CliConfig` carry none, because the entry classes of each protocol
register each config that implements the contract of that protocol.

**This port reads no environment file.** There is no `env()` helper and no
`.env` loader. The one environment write is the timezone, which `App.start()`
writes to `process.env.TZ`.

### Config callbacks

The application runs each callback during bootstrap, after it registers the
config and the container:

```ts
publishProviderCallbacks(): void {
    for (const callback of this.config.callbacks) {
        callback(this);
    }
}
```

A callback takes the application, so it reaches the container through
`getContainer()`.

## The bootstrap sequence

`App.start()` runs five steps:

```ts
static start(config: ConfigContract): ApplicationContract {
    if (config.debugMode) {
        this.defaultExceptionHandler();
    }

    this.appStart();
    this.directory(config.dir);
    this.bootstrapTimezone(config.timezone);

    return this.app(config);
}
```

1. **The debug handler.** `defaultExceptionHandler()` runs in debug mode. The
   base method does nothing, and a subclass overrides it.
2. **The start time.** `appStart()` records `performance.now()` once. A second
   call keeps the first value.
3. **The base directory.** `directory()` writes `config.dir` to
   `Directory.basePath`.
4. **The timezone.** `bootstrapTimezone()` writes the timezone to
   `process.env.TZ`, in the spelling that the runtime uses. It throws
   `ApplicationInvalidTimezoneIdException` for an id that does not exist.
5. **The application.** `app()` builds the container, builds the `Valkyrja`
   application, and registers the services.

`bootstrapServices()` then does the rest:

1. Register the config in `bindConfig()`: under `ConfigContract`, under `Config`, and
   under the `id` of its class.
2. Register the container under `ContainerServiceId.Contract`.
3. Register the application under `ApplicationServiceId.ApplicationContract` in
   `bindApplication()`.
4. Run the config callbacks.
5. Load the container data.

The entry classes of a protocol override `bindConfig()` and `bindApplication()` to
register the contracts of that protocol. An override calls its parent:

```ts
static override bindConfig(config: ConfigContract, container: ContainerContract): void {
    super.bindConfig(config, container);

    container.setSingleton(AppServiceId.ConfigContract, config);
}
```

`loadContainerData()` publishes the data when the container does not hold it
already, then merges it:

```ts
static loadContainerData(container: ContainerContract): void {
    if (!container.isSingleton(ContainerServiceId.Data)) {
        this.publishContainerData(container);
    }

    const containerData = container.getSingleton<ContainerData>(ContainerServiceId.Data);

    container.setFromData(containerData);
}
```

## The application

`ApplicationContract` declares ten methods:

```ts
export interface ApplicationContract {
    getContainer(): ContainerContract;
    publishProviderCallbacks(): void;
    getProviders(): ComponentProviderContract[];
    getContainerProviders(): ServiceProviderContract[];
    getEventProviders(): ListenerProviderContract[];
    getCliProviders(): CliRouteProviderContract[];
    getHttpProviders(): HttpRouteProviderContract[];
    getDebugMode(): boolean;
    getEnvironment(): string;
    getVersion(): string;
}
```

`Kernel/Abstract/Valkyrja` is the implementation that each protocol extends. It caches each
provider list, so a second call for a list that holds one entry or more does no work.

Warning: each cache guard tests the list for a length. A list that resolves to
empty therefore has no cached state, and every later call builds it again. An
application that registers no listener provider rebuilds the event provider list
on each `getEventProviders()` call.

`Kernel/Abstract/ChildApplication` wraps a parent and one container. Every method
delegates to the parent, and `getContainer()` returns the child container. A protocol
that serves many requests from one process extends it.

## The provider hierarchy

A component provider names the providers for one component:

```ts
export interface ComponentProviderContract {
    getComponentProviders(app: ApplicationContract): ComponentProviderContract[];
    getContainerProviders(app: ApplicationContract): ServiceProviderContract[];
    getEventProviders(app: ApplicationContract): ListenerProviderContract[];
    getCliProviders(app: ApplicationContract): CliRouteProviderContract[];
    getHttpProviders(app: ApplicationContract): HttpRouteProviderContract[];
}
```

| Method                    | Returns                                                        |
| :------------------------ | :------------------------------------------------------------- |
| `getComponentProviders()` | The component providers this one depends on                    |
| `getContainerProviders()` | The service providers, see [Container](../Container/README.md) |
| `getEventProviders()`     | The listener providers, see [Event](../Event/README.md)        |
| `getCliProviders()`       | The CLI route providers, see [Cli](../Cli/README.md)           |
| `getHttpProviders()`      | The HTTP route providers, see [Http](../Http/README.md)        |

### Loading order

`getProviders()` walks the tree depth first. A child provider lands in the list
before its parent, so a component that another component depends on registers
first.

The walk adds a provider each time the tree names it, and it never removes a
repeat. Two components that name one provider add it twice. Each of the four typed
lists keeps its repeats too. A later registration replaces an earlier one.

A cycle throws `ApplicationProviderCycleException`. A cycle is a provider that
names itself, directly or through its dependencies. The walk compares classes,
because a provider list constructs a new instance each time it runs:

```ts
class BillingComponentProvider extends ApplicationComponentProvider {
    // InvoiceComponentProvider names BillingComponentProvider, so this throws.
    override getComponentProviders(): ComponentProviderContract[] {
        return [new InvoiceComponentProvider()];
    }
}
```

### The built-in component providers

| Class                                     | Names                                                                               |
| :---------------------------------------- | :---------------------------------------------------------------------------------- |
| `ApplicationComponentProvider`            | Container and Event                                                                 |
| `HttpApplicationComponentProvider`        | `ApplicationComponentProvider`, and the HTTP components                             |
| `CliApplicationComponentProvider`         | `ApplicationComponentProvider`, and the CLI components                              |
| `CliWithHttpApplicationComponentProvider` | `CliApplicationComponentProvider`, the HTTP components, and the `http:list` command |

`HttpApplicationComponentProvider` is in `Http/Application/Provider`,
`CliApplicationComponentProvider` is in `Cli/Application/Provider`, and the others are in
`Application/Provider`.

Note that `PublishableComponentProviderContract` is declared, and nothing in
this port implements or reads it.

### Writing a component provider

Return the providers for your component, and return an empty array for each kind
your component does not use:

```ts
export class AppComponentProvider implements ComponentProviderContract {
    getComponentProviders(_app: ApplicationContract): ComponentProviderContract[] {
        return [new HttpApplicationComponentProvider()];
    }

    getContainerProviders(_app: ApplicationContract): ServiceProviderContract[] {
        return [new AppServiceProvider()];
    }

    getEventProviders(_app: ApplicationContract): ListenerProviderContract[] {
        return [];
    }

    getCliProviders(_app: ApplicationContract): CliRouteProviderContract[] {
        return [];
    }

    getHttpProviders(_app: ApplicationContract): HttpRouteProviderContract[] {
        return [];
    }
}
```

## Directories

`Directory` holds a static path segment for each directory, and a method that
joins it onto the base path:

```ts
Directory.basePath = config.dir;

Directory.storageDirectory('logs/app.log');
```

| Method                             | Reads                     |
| :--------------------------------- | :------------------------ |
| `baseDirectory()`                  | `basePath`                |
| `appDirectory()`                   | `app`                     |
| `dataDirectory()`                  | `data`                    |
| `envDirectory()`                   | `env`                     |
| `publicDirectory()`                | `public`                  |
| `resourcesDirectory()`             | `resources`               |
| `srcDirectory()`                   | `src`                     |
| `storageDirectory()`               | `storage`                 |
| `frameworkStorageDirectory()`      | `storage/framework`       |
| `frameworkStorageCacheDirectory()` | `storage/framework/cache` |
| `logsStorageDirectory()`           | `storage/logs`            |
| `testsDirectory()`                 | `tests`                   |
| `vendorDirectory()`                | `node_modules`            |

Each static segment is writable, so an application changes one at bootstrap.
`path()` adds a leading `/` when the argument does not start with one.

Note that `vendorPath` is `node_modules`, and the PHP reference uses `vendor`.

## Framework information

`ApplicationInfo` holds four constants:

| Constant                  | Holds                                   |
| :------------------------ | :-------------------------------------- |
| `VERSION`                 | The released version of the framework   |
| `VERSION_BUILD_DATE_TIME` | When the release job built that version |
| `ASCII`                   | The Valkyrja word mark, as ASCII art    |
| `ICON`                    | The Valkyrja icon, as block characters  |

The release job rewrites `VERSION` and `VERSION_BUILD_DATE_TIME`. Read
`getVersion()` on the application instead of the constant, because the config
holds the version the application runs under.

## Debug mode

`debugMode` changes six things:

- `App.start()` calls `defaultExceptionHandler()`.
- The entry point registers a throwable handler. See
  [Throwable](../Throwable/README.md).
- `EventServiceProvider` rebuilds the listener data from the providers, instead
  of loading the cached data. See [Event](../Event/README.md).
- `HttpRoutingServiceProvider` rebuilds the HTTP route data the same way. See
  [Http](../Http/README.md).
- `CliRoutingServiceProvider` rebuilds the CLI route data the same way. See
  [Cli](../Cli/README.md).
- `HttpServerServiceProvider` passes the flag into `RequestHandler`, and the
  handler then rethrows a throwable instead of building a response. See
  [Http](../Http/README.md).

Warning: route data is not loaded from the cache in debug mode. Both routing
components build it again on each boot.

Warning: keep `debugMode` false in production. A debug boot walks every provider
on each start.

## Container bindings

| Id                                         | Holds           |
| :----------------------------------------- | :-------------- |
| `ApplicationServiceId.ApplicationContract` | The application |
| `ApplicationServiceId.ConfigContract`      | The config      |
| `ApplicationServiceId.Config`              | The config      |

The entry point registers each of these directly. No service provider publishes
them. The entry classes of a protocol also register the ids of `HttpApplicationServiceId` or
of `CliApplicationServiceId`.

## Exceptions

`ApplicationRuntimeException` and `ApplicationInvalidArgumentException` are the
abstract bases. Both implement `ApplicationThrowable`.
`ApplicationInvalidTimezoneIdException` and `ApplicationProviderCycleException`
extend `ApplicationInvalidArgumentException`. See [Throwable](../Throwable/README.md)
for the hierarchy.
