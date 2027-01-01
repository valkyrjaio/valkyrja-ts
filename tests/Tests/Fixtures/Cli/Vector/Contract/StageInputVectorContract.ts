/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */
/**
 * What the middleware at the first stage and the route do in a Cli vector of the stage input.
 */
export interface StageInputVectorContract {
    arrival: 'passes' | 'replaces' | 'answers' | 'throws';
    route: 'answers' | 'throws' | 'missing';
}
