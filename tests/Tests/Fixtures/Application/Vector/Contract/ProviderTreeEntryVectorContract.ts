/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * The provider ids that one component provider of a provider tree returns.
 */
export interface ProviderTreeEntryVectorContract {
    components: string[];
    container: string[];
    event: string[];
    http?: string[];
    cli?: string[];
}
