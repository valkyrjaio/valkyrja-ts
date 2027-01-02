# The Cli Application

## Introduction

`Cli/Application` boots a CLI application. It builds on the Application component,
which holds what the application of every protocol shares. The
[Application README](../../Application/README.md) covers the base config properties, the
bootstrap sequence, and the provider hierarchy.

| Class                                         | Is                                                                  |
| :-------------------------------------------- | :------------------------------------------------------------------ |
| `Kernel/Contract/ApplicationContract`         | The CLI application contract                                        |
| `Kernel/Valkyrja`                             | The CLI application                                                 |
| `Provider/Contract/ComponentProviderContract` | The contract of a component provider with CLI commands              |
| `Provider/CliApplicationComponentProvider`    | The components that a CLI application needs                         |
| `Data/Contract/CliConfigContract`             | The CLI application config                                          |
| `Data/CliConfig`                              | The default implementation of the CLI application config            |
| `Entry/App`                                   | The entry class                                                     |
| `Constant/CliApplicationServiceId`            | The service ids of the application contract and the config contract |

A CLI process runs one command and exits. There is no child application, no worker base,
and no entry class per runtime.

## Configuration

`CliConfigContract` extends the shared `ConfigContract`. It adds the application name, the
default command name, and one middleware list for each CLI stage. Each list holds the
binding keys of the middleware that runs globally at that stage. `CliConfig` implements the
contract, and gives each added property a default:

| Property                    | Default                                                                                                        |
| :-------------------------- | :------------------------------------------------------------------------------------------------------------- |
| `applicationName`           | `'valkyrja'`, the caller of the input when the argument vector is empty                                        |
| `defaultCommandName`        | `CliCommandName.LIST`, the command that runs when the input names none                                         |
| `inputReceivedMiddleware`   | `CheckForHelpOptionsMiddleware`, `CheckForVersionOptionsMiddleware`, `CheckGlobalInteractionOptionsMiddleware` |
| `routeMatchedMiddleware`    | Empty                                                                                                          |
| `routeNotMatchedMiddleware` | `CheckCommandForTypoMiddleware`                                                                                |
| `routeDispatchedMiddleware` | Empty                                                                                                          |
| `throwableCaughtMiddleware` | `LogThrowableCaughtMiddleware`, `OutputThrowableCaughtMiddleware`                                              |
| `processExitingMiddleware`  | Empty                                                                                                          |

Warning: a list that you set replaces the default. List a built-in again to keep it.

Extend `CliConfig` to keep its defaults, and name the component provider of your
application:

```ts
import { CliConfig } from '@valkyrjaio/valkyrja/Cli/Application/Data/CliConfig.ts';
import { CliServerServiceId } from '@valkyrjaio/valkyrja/Cli/Server/Constant/CliServerServiceId.ts';

import type { ComponentProviderContract } from '@valkyrjaio/valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';

export class Config extends CliConfig {
    override readonly applicationName: string = 'myapp';
    override readonly providers: ComponentProviderContract[] = [new AppCliComponentProvider()];
    override readonly inputReceivedMiddleware: string[] = [
        CliServerServiceId.CheckForHelpOptionsMiddleware,
        CliServerServiceId.CheckForVersionOptionsMiddleware,
        CliServerServiceId.CheckGlobalInteractionOptionsMiddleware,
        AppServiceId.MaintenanceModeMiddleware,
    ];
}
```

A class can also implement `CliConfigContract` directly. It then declares every property
itself.

## The component provider

`CliApplicationComponentProvider` names `ApplicationComponentProvider` first, and then the
CLI interaction, middleware, routing, and server components.

A component provider that declares CLI commands implements Cli's
`ComponentProviderContract`, which extends the shared contract:

```ts
import { CliApplicationComponentProvider } from '@valkyrjaio/valkyrja/Cli/Application/Provider/CliApplicationComponentProvider.ts';

import type { ApplicationContract } from '@valkyrjaio/valkyrja/Application/Kernel/Contract/ApplicationContract.ts';
import type { ComponentProviderContract as SharedComponentProviderContract } from '@valkyrjaio/valkyrja/Application/Provider/Contract/ComponentProviderContract.ts';
import type { ComponentProviderContract } from '@valkyrjaio/valkyrja/Cli/Application/Provider/Contract/ComponentProviderContract.ts';

export class AppCliComponentProvider implements ComponentProviderContract {
    getComponentProviders(_app: ApplicationContract): SharedComponentProviderContract[] {
        return [new CliApplicationComponentProvider()];
    }

    getContainerProviders(_app: ApplicationContract): ServiceProviderContract[] {
        return [new AppCliServiceProvider()];
    }

    getCliProviders(_app: ApplicationContract): CliRouteProviderContract[] {
        return [new AppCliRouteProvider()];
    }

    // getEventProviders() and getHttpProviders() each return [].
}
```

`CliApplicationComponentProvider` registers no HTTP component. A CLI application that uses
the `http:list` command also lists `HttpApplicationComponentProvider`, and the provider of
the command. List the component providers that declare your HTTP routes too, because
`http:list` reads the routes of the CLI application itself:

```ts
import { CliApplicationComponentProvider } from '@valkyrjaio/valkyrja/Cli/Application/Provider/CliApplicationComponentProvider.ts';
import { HttpApplicationComponentProvider } from '@valkyrjaio/valkyrja/Http/Application/Provider/HttpApplicationComponentProvider.ts';
import { HttpRoutingCliComponentProvider } from '@valkyrjaio/valkyrja/Http/Routing/Provider/HttpRoutingCliComponentProvider.ts';

export class Config extends CliConfig {
    override readonly providers: ComponentProviderContract[] = [
        new CliApplicationComponentProvider(),
        new HttpApplicationComponentProvider(),
        new HttpRoutingCliComponentProvider(),
        new AppHttpRouteComponentProvider(),
    ];
}
```

## The application

`Kernel/Contract/ApplicationContract` extends the shared `ApplicationContract`. Its
`getCliProviders()` returns the CLI route providers that the component providers declare.

The boot registers the application under the shared id and under Cli's id, and both resolve
to the same object:

```ts
const app = container.getSingleton<ApplicationContract>(CliApplicationServiceId.ApplicationContract);

const routeProviders = app.getCliProviders();
```

The boot also registers the config under `CliApplicationServiceId.CliConfigContract`. Two
steps of the entry class do this work, `bindApplication()` and `bindConfig()`. An override
of either one calls its parent.

## Entry point

`App.run()` boots the application, and it runs the input handler:

```ts
import { App } from '@valkyrjaio/valkyrja/Cli/Application/Entry/App.ts';

App.run(new Config());
```

`App.getInput()` builds the input from `process.argv`. It drops the first element, because
that element is the interpreter path, and the factory expects the vector to start with the
caller. Override it to change how the framework reads the input:

```ts
export class AppCli extends App {
    static override getInput(config: CliConfigContract): InputContract {
        return InputFactory.fromGlobals(['cli', 'queue:work'], config.applicationName, config.defaultCommandName);
    }
}
```

See [Cli](../README.md) for the command-line syntax.
