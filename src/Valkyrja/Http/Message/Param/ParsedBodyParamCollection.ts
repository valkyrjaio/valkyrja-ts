/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ParsedBodyParamCollectionContract } from './Contract/ParsedBodyParamCollectionContract.ts';
import { ListParamCollection } from './Abstract/ListParamCollection.ts';

export class ParsedBodyParamCollection extends ListParamCollection implements ParsedBodyParamCollectionContract {}
