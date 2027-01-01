/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { FormatVectorContract } from './FormatVectorContract.ts';

/**
 * A message of a Cli vector: a text, or a text with formats.
 */
export type MessageVectorContract = string | { text: string; formats?: FormatVectorContract[] };
