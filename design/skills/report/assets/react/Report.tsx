import { ReportWorkspace } from '@nkzw/design/report-workspace';

export const title = 'Untitled report';

export default function Report() {
  // Build the interaction around the reader's decision. Each section accepts any React content.
  return (
    <ReportWorkspace sections={[{ content: null, id: 'start', label: title }]} title={title} />
  );
}
