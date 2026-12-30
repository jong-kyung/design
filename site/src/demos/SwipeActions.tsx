import { SwipeActions, Box, Button, Notification } from '@nkzw/design';
import { ArchiveIcon } from '@phosphor-icons/react/Archive';
import { CableCarIcon } from '@phosphor-icons/react/CableCar';
import { CloudSnowIcon } from '@phosphor-icons/react/CloudSnow';
import { CoffeeIcon } from '@phosphor-icons/react/Coffee';
import { EnvelopeIcon } from '@phosphor-icons/react/Envelope';
import { EnvelopeOpenIcon } from '@phosphor-icons/react/EnvelopeOpen';
import { FlagIcon } from '@phosphor-icons/react/Flag';
import { useState } from 'react';
const messages = [
  ['Gondola', 'First ride at 8 am', CableCarIcon, 'var(--nkzw-purple-text)'],
  ['Snow report', '18 cm overnight', CloudSnowIcon, 'var(--nkzw-accent)'],
  ['Ridge café', 'Table for two', CoffeeIcon, 'var(--nkzw-orange-text)'],
] as const;
export function Demo({
  direction,
  fullSwipe,
  preview = false,
}: {
  direction: 'left' | 'right' | 'both';
  fullSwipe: boolean;
  preview?: boolean;
}) {
  const [flags, setFlags] = useState(new Set<string>());
  const [archived, archive] = useState<Array<string>>([]);
  const [notify, show] = useState(false);
  function toggle(key: string) {
    setFlags((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }
  const last = archived.at(-1);
  return (
    <Box
      style={{
        maxWidth: 390,
        minHeight: 218,
        overflow: 'hidden',
        padding: 0,
        position: 'relative',
        width: '100%',
      }}
    >
      {messages.map(([name, detail, Icon, color]) => {
        const read = flags.has('read' + name);
        const flagged = flags.has(name);
        return (
          <SwipeActions
            collapsed={archived.includes(name)}
            defaultOpen={
              preview && name === 'Snow report'
                ? direction === 'left'
                  ? 'end'
                  : 'start'
                : undefined
            }
            end={
              direction === 'right'
                ? undefined
                : [
                    {
                      action: () => {
                        archive((rows) => [...rows, name]);
                        show(true);
                      },
                      icon: <ArchiveIcon />,
                      label: 'Archive',
                    },
                    {
                      action: () => toggle(name),
                      icon: <FlagIcon />,
                      label: flagged ? 'Unflag' : 'Flag',
                      tone: 'warning',
                    },
                  ]
            }
            fullSwipe={fullSwipe ? 'both' : undefined}
            key={name}
            label={'Actions for ' + name}
            start={
              direction === 'left'
                ? undefined
                : [
                    {
                      action: () => toggle('read' + name),
                      icon: read ? <EnvelopeIcon /> : <EnvelopeOpenIcon />,
                      label: read ? 'Unread' : 'Read',
                      tone: 'success',
                    },
                  ]
            }
          >
            <div
              style={{
                alignItems: 'center',
                display: 'flex',
                gap: 12,
                height: 72,
                paddingInlineStart: 12,
              }}
            >
              <span
                style={{
                  background: 'color-mix(in srgb, currentColor 12%, transparent)',
                  borderRadius: 'var(--nkzw-radius)',
                  color,
                  display: 'grid',
                  height: 40,
                  placeItems: 'center',
                  width: 40,
                }}
              >
                <Icon size={25} weight="duotone" />
              </span>
              <div style={{ color: read ? 'var(--nkzw-muted)' : undefined }}>
                <span style={{ fontWeight: read ? 400 : 620 }}>{name}</span>{' '}
                {flagged && (
                  <FlagIcon aria-label="Flagged" color="var(--nkzw-orange-text)" weight="fill" />
                )}
                <div className="nkzw-hint">{detail}</div>
              </div>
            </div>
          </SwipeActions>
        );
      })}
      {archived.length === messages.length && (
        <Button
          onClick={() => {
            archive([]);
            show(false);
          }}
        >
          Restore all
        </Button>
      )}
      {notify && last && (
        <Notification
          action={() => {
            archive(archived.slice(0, -1));
            show(false);
          }}
          actionLabel="Undo"
          onDismiss={() => show(false)}
        >
          {last} archived
        </Notification>
      )}
    </Box>
  );
}
