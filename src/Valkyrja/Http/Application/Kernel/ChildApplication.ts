/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ChildApplication as AbstractChildApplication } from '../../../Application/Kernel/Abstract/ChildApplication.ts';

import type { ApplicationContract } from './Contract/ApplicationContract.ts';

export class ChildApplication extends AbstractChildApplication implements ApplicationContract {}
