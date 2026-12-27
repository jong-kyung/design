import { Markdown } from '@nkzw/design/markdown';
import { Fragment } from 'react';

export function Prompt({ text }: { text: string }) {
  return (
    <div aria-label="Agent prompt" className="promptText setupPrompt" role="region">
      <Markdown>{text}</Markdown>
    </div>
  );
}

export function Terminal({ command, inline = false }: { command: string; inline?: boolean }) {
  const [start, ...flags] = command.split(/ (?=--)/);
  const [runner, packageName, task] = start.split(' ');
  return (
    <code
      className={inline ? 'terminalCommand' : 'terminalCommand promptText setupCommand'}
      tabIndex={inline ? undefined : 0}
    >
      <span>
        <b>{runner}</b> <span className="packageName">{packageName}</span> {task}
      </span>
      {flags.map((arg) => {
        const [flag, value] = arg.split(' ');
        return (
          <Fragment key={flag}>
            {' '}
            <span>
              <span className="flag">{flag}</span>
              {value && (
                <>
                  {' '}
                  <span className="value">{value}</span>
                </>
              )}
            </span>
          </Fragment>
        );
      })}
    </code>
  );
}
