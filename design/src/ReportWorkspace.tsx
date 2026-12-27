import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Button } from './index.js';
import { Page } from './layout.js';
import { useMessages } from './locale.js';
import { observeSections } from './report/observeSections.js';
import '#styles/report-workspace';

export type ReportSection = {
  content: ReactNode;
  description?: ReactNode;
  /** Stable fragment for the standalone document. */
  id: string;
  label: string;
  title?: ReactNode;
};

export type ReportWorkspaceProps = {
  /** Scroll inside the available height without taking over the host URL. */
  embedded?: boolean;
  layout?: 'rail' | 'column' | 'split';
  navigationLabel?: string;
  onReset?: () => void;
  sections: ReadonlyArray<ReportSection>;
  title: string;
};

export function ReportWorkspace({
  embedded = false,
  layout = 'rail',
  navigationLabel,
  onReset,
  sections,
  title,
}: ReportWorkspaceProps) {
  const messages = useMessages();
  const prefix = useId();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const rail = layout === 'rail';
  const sectionIds = JSON.stringify(sections.map(({ id }) => id));
  useEffect(() => {
    const element = root.current;
    if (!element || !rail) {
      return;
    }
    const nodes = Array.from(
      element.querySelectorAll<HTMLElement>(
        ':scope > .nkzw-report-layout > .nkzw-report > article > section',
      ),
    );
    return observeSections(nodes, setActive, embedded ? element : undefined);
  }, [rail, embedded, sectionIds]);
  const reset = onReset && (
    <Button icon={<ArrowCounterClockwiseIcon />} onClick={onReset} variant="quiet">
      {messages.reset}
    </Button>
  );
  const fragment = (id: string) => (embedded ? prefix + '-' + id : id);
  const Heading = embedded ? 'h2' : 'h1';
  const Subheading = embedded ? 'h3' : 'h2';
  return (
    <div
      className="nkzw-report-workspace"
      data-embedded={embedded || undefined}
      data-layout={layout}
      ref={root}
    >
      <div className="nkzw-report-layout">
        {rail && (
          <nav aria-label={navigationLabel ?? title}>
            <strong>{title}</strong>
            {sections.map(({ id, label }, index) => (
              <a
                aria-current={index === active ? 'location' : undefined}
                href={'#' + fragment(id)}
                key={id}
                onClick={
                  embedded
                    ? (event) => {
                        event.preventDefault();
                        const section = document.getElementById(fragment(id));
                        const el = root.current;
                        if (section && el) {
                          el.scrollTop +=
                            section.getBoundingClientRect().top -
                            el.getBoundingClientRect().top -
                            24;
                          section.focus({ preventScroll: true });
                        }
                      }
                    : undefined
                }
              >
                {label}
              </a>
            ))}
            {reset}
          </nav>
        )}
        <Page className="nkzw-report" width="standard">
          <article aria-label={title} className="nkzw-report-article">
            {sections.map(({ content, description, id, label, title: heading }, index) => {
              const Tag = index ? Subheading : Heading;
              return (
                <section id={fragment(id)} key={id} tabIndex={-1}>
                  <header>
                    <Tag>{heading ?? (index ? label : title)}</Tag>
                    {description && <p>{description}</p>}
                    {!index && !rail && reset}
                  </header>
                  <div className="nkzw-report-content">{content}</div>
                </section>
              );
            })}
          </article>
        </Page>
      </div>
    </div>
  );
}
