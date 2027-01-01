/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { CliConfigContract } from '../../../Application/Data/Contract/CliConfigContract.ts';
import { ExitCode } from '../../Interaction/Enum/ExitCode.ts';
import { TextColor } from '../../Interaction/Enum/TextColor.ts';
import { TextColorFormat } from '../../Interaction/Format/TextColorFormat.ts';
import { Formatter } from '../../Interaction/Formatter/Formatter.ts';
import { HighlightedTextFormatter } from '../../Interaction/Formatter/HighlightedTextFormatter.ts';
import { Banner } from '../../Interaction/Message/Banner.ts';
import type { MessageContract } from '../../Interaction/Message/Contract/MessageContract.ts';
import { ErrorMessage } from '../../Interaction/Message/ErrorMessage.ts';
import { Header } from '../../Interaction/Message/Header.ts';
import { Message } from '../../Interaction/Message/Message.ts';
import { Messages } from '../../Interaction/Message/Messages.ts';
import { NewLine } from '../../Interaction/Message/NewLine.ts';
import type { OutputContract } from '../../Interaction/Output/Contract/OutputContract.ts';
import type { OutputFactoryContract } from '../../Interaction/Output/Factory/Contract/OutputFactoryContract.ts';
import { HelpOptionParameter } from '../../Routing/Data/Option/HelpOptionParameter.ts';
import { NoInteractionOptionParameter } from '../../Routing/Data/Option/NoInteractionOptionParameter.ts';
import { QuietOptionParameter } from '../../Routing/Data/Option/QuietOptionParameter.ts';
import { SilentOptionParameter } from '../../Routing/Data/Option/SilentOptionParameter.ts';
import { VersionOptionParameter } from '../../Routing/Data/Option/VersionOptionParameter.ts';
import type { ArgumentParameterContract } from '../../Routing/Data/Contract/ArgumentParameterContract.ts';
import type { OptionParameterContract } from '../../Routing/Data/Contract/OptionParameterContract.ts';
import type { RouteCollectionContract } from '../../Routing/Collection/Contract/RouteCollectionContract.ts';
import type { RouteContract } from '../../Routing/Data/Contract/RouteContract.ts';
import { ArgumentValueMode } from '../../Routing/Enum/ArgumentValueMode.ts';
import { OptionMode } from '../../Routing/Enum/OptionMode.ts';
import { OptionValueMode } from '../../Routing/Enum/OptionValueMode.ts';

export class HelpCommand {
    protected helpRoute!: RouteContract;

    constructor(
        protected config: CliConfigContract,
        protected route: RouteContract,
        protected collection: RouteCollectionContract,
        protected outputFactory: OutputFactoryContract,
    ) {}

    static help(): MessageContract {
        return new Message('A command to get help for a specific command.');
    }

    run(): OutputContract {
        const commandName = this.route.getOptionValue('command');

        if (!this.collection.has(commandName)) {
            return this.outputFactory
                .createOutput()
                .withExitCode(ExitCode.ERROR)
                .withAddedMessages(new Banner(new ErrorMessage(`Command \`${commandName}\` was not found.`)));
        }

        this.helpRoute = this.collection.get(commandName);

        const output = this.outputFactory
            .createOutput()
            .withMessages(new Header(this.config.namespace, this.config.version, this.route));

        return this.getHelpText(output);
    }

    protected getHelpText(output: OutputContract): OutputContract {
        const route = this.helpRoute;
        const argumentMessages = this.getArgumentsMessages();
        const optionMessages = this.getOptionsMessages();

        output = output.withAddedMessages(
            new NewLine(),
            this.getNameMessages(),
            new NewLine(),
            new NewLine(),
            this.getDescriptionMessages(),
            new NewLine(),
            new NewLine(),
            this.getUsageMessages(),
            new NewLine(),
            new NewLine(),
            ...argumentMessages,
            ...optionMessages,
        );

        if (route.hasHelpText()) {
            const helpText = route.getHelpTextMessage();

            return output.withAddedMessages(this.getHelpTextMessages(helpText), new NewLine());
        }

        return output;
    }

    protected getOptionsMessages(): MessageContract[] {
        const route = this.helpRoute;
        const optionMessages: MessageContract[] = [];

        if (route.hasOptions()) {
            optionMessages.push(this.getOptionsHeadingMessages());
            optionMessages.push(new NewLine());

            for (const option of route.getOptions()) {
                optionMessages.push(this.getOptionMessages(option));
            }
        }

        optionMessages.push(this.getGlobalOptionsHeadingMessages());
        optionMessages.push(new NewLine());
        optionMessages.push(this.getOptionMessages(new QuietOptionParameter()));
        optionMessages.push(this.getOptionMessages(new SilentOptionParameter()));
        optionMessages.push(this.getOptionMessages(new NoInteractionOptionParameter()));
        optionMessages.push(this.getOptionMessages(new HelpOptionParameter()));
        optionMessages.push(this.getOptionMessages(new VersionOptionParameter()));

        return optionMessages;
    }

    protected getArgumentsMessages(): MessageContract[] {
        const route = this.helpRoute;
        const argumentMessages: MessageContract[] = [];

        if (route.hasArguments()) {
            argumentMessages.push(this.getArgumentsHeadingMessages());
            argumentMessages.push(new NewLine());

            for (const argument of route.getArguments()) {
                argumentMessages.push(this.getArgumentMessages(argument));
            }
        }

        return argumentMessages;
    }

    protected getNameMessages(): Messages {
        return new Messages(
            new Message('Name: ', new HighlightedTextFormatter()),
            new Message(this.helpRoute.getName()),
        );
    }

    protected getDescriptionMessages(): Messages {
        return new Messages(
            new Message('Description:', new HighlightedTextFormatter()),
            new NewLine(),
            this.getIndentedText(new Message(this.helpRoute.getDescription())),
        );
    }

    protected getHelpTextMessages(helpText: MessageContract): Messages {
        return new Messages(
            new Message('Help:', new HighlightedTextFormatter()),
            new NewLine(),
            this.getIndentedText(helpText),
            new NewLine(),
        );
    }

    protected getUsageMessages(): Messages {
        const route = this.helpRoute;
        let usage = route.getName();

        if (route.hasOptions()) {
            usage += ' [options]';
        }

        usage += ' [global options]';

        if (route.hasArguments()) {
            for (const argument of route.getArguments()) {
                usage +=
                    ' [' +
                    argument.getName() +
                    (argument.getValueMode() === ArgumentValueMode.ARRAY ? '...' : '') +
                    ']';
            }
        }

        return new Messages(
            new Message('Usage:', new HighlightedTextFormatter()),
            new NewLine(),
            this.getIndentedText(new Message(usage)),
        );
    }

    protected getOptionsHeadingMessages(): Messages {
        return new Messages(new Message('Options:', new HighlightedTextFormatter()));
    }

    protected getGlobalOptionsHeadingMessages(): Messages {
        return new Messages(new Message('Global Options:', new HighlightedTextFormatter()));
    }

    protected getOptionMessages(option: OptionParameterContract): Messages {
        const msgs: MessageContract[] = [];

        msgs.push(new Message('  '));
        msgs.push(new Message('--' + option.getName(), new Formatter(new TextColorFormat(TextColor.MAGENTA))));

        this.addShortNamesOptionMessages(msgs, option);
        this.addValueDisplayNameOptionMessages(msgs, option);

        msgs.push(new NewLine());
        msgs.push(new Message('    '));
        msgs.push(new Message(option.getDescription()));

        this.addValidValuesOptionMessages(msgs, option);

        msgs.push(new NewLine());
        msgs.push(new NewLine());

        return new Messages(...msgs);
    }

    protected addShortNamesOptionMessages(messages: MessageContract[], option: OptionParameterContract): void {
        const shortNames = option.getShortNames();

        if (shortNames.length > 0) {
            messages.push(new Message(', '));
            messages.push(
                new Message('-' + shortNames.join('|'), new Formatter(new TextColorFormat(TextColor.MAGENTA))),
            );
        }
    }

    protected addValueDisplayNameOptionMessages(messages: MessageContract[], option: OptionParameterContract): void {
        if (option.hasValueDisplayName()) {
            const valueDisplayName = option.getValueDisplayName();

            messages.push(new Message(' '));

            let text = '';

            if (option.getValueMode() === OptionValueMode.ARRAY) {
                text = '...';
            }

            if (option.getMode() === OptionMode.REQUIRED) {
                text += '=' + valueDisplayName;
            } else {
                text += '[=' + valueDisplayName + ']';
            }

            messages.push(new Message(text, new HighlightedTextFormatter()));
        }
    }

    protected addValidValuesOptionMessages(messages: MessageContract[], option: OptionParameterContract): void {
        const validValues = option.getValidValues();

        if (validValues.length > 0) {
            const defaultValue = option.getDefaultValue();
            const valueSpacing = '\n      - ';

            messages.push(new NewLine());
            messages.push(new NewLine());
            messages.push(new Message('    '));
            messages.push(new Message('Valid values:'));

            for (const validValue of validValues) {
                messages.push(new Message(`${valueSpacing}\`${validValue}\``));

                if (validValue === defaultValue) {
                    messages.push(new Message(' (default)', new HighlightedTextFormatter()));
                }
            }
        }
    }

    protected getArgumentsHeadingMessages(): Messages {
        return new Messages(new Message('Arguments:', new HighlightedTextFormatter()));
    }

    protected getArgumentMessages(argument: ArgumentParameterContract): Messages {
        return new Messages(
            new Message('  '),
            new Message(argument.getName()),
            new NewLine(),
            new Message('    '),
            new Message(argument.getDescription()),
            new NewLine(),
            new NewLine(),
        );
    }

    protected getIndentedText(message: MessageContract): MessageContract {
        const spaces = '  ';
        const maxWidth = 100;
        const lines: string[] = [];
        let currentLine: string = spaces;

        for (const [index, word] of message.getText().split(' ').entries()) {
            if (index === 0) {
                currentLine += word;
            } else if (currentLine.length + word.length + 1 <= maxWidth) {
                currentLine += ' ' + word;
            } else {
                lines.push(currentLine);
                // The limit leaves out the indent of every line after the first
                currentLine = word;
            }
        }

        lines.push(currentLine);

        return message.withText(lines.join('\n' + spaces));
    }
}
