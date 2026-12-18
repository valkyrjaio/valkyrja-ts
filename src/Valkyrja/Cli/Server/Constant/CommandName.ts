/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class CliCommandName {
    static readonly HELP: string = 'help' as const;
    static readonly LIST: string = 'list' as const;
    static readonly LIST_BASH: string = 'list:bash' as const;
    static readonly VERSION: string = 'version' as const;
    static readonly HTTP_LIST: string = 'http:list' as const;
    static readonly DATA_GENERATE: string = 'data:generate' as const;
}
