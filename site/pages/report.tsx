import dashboard from '../src/examples/Dashboard.tsx?raw';
import { ExamplePage } from '../src/examples/ExamplePage.js';
import measurements from '../src/examples/measurements.ts?raw';
import Report from '../src/examples/Report.js';
import code from '../src/examples/Report.tsx?raw';
import dashboardStyle from '../src/examples/dashboard.css?raw';
import style from '../src/examples/report.css?raw';

export default function Page() {
  return (
    <ExamplePage
      example="report"
      files={[
        { code, name: 'Report.tsx' },
        { code: dashboard, name: 'Dashboard.tsx' },
        { code: dashboardStyle, language: 'css', name: 'dashboard.css' },
        { code: style, language: 'css', name: 'report.css' },
        { code: measurements, name: 'measurements.ts' },
      ]}
      title="Streaming in fate"
    >
      <Report />
    </ExamplePage>
  );
}
