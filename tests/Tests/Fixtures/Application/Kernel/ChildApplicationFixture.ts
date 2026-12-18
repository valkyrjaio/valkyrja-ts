/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ChildApplication } from '../../../../../src/Valkyrja/Application/Kernel/Abstract/ChildApplication.ts';

/**
 * A concrete child application with no protocol reader, to test the shared forwarding.
 */
export class ChildApplicationFixture extends ChildApplication {}
