import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const assets = fileURLToPath(new URL('../assets/', import.meta.url));
const examples = ['performance', 'architecture', 'planning', 'debugging', 'comparison', 'budget'];
export function createReport([folder, example, ...rest]) {
  if (!folder || (example !== undefined && !examples.includes(example)) || rest.length) {
    throw new Error(
      'Choose a new directory and optionally an example (' + examples.join(', ') + ').',
    );
  }
  const target = resolve(folder);
  if (existsSync(target) && readdirSync(target).length) {
    throw new Error('Choose an empty report directory.');
  }
  mkdirSync(target, { recursive: true });
  cpSync(join(assets, 'react'), target, { recursive: true });
  cpSync(join(assets, 'OptionLabel.tsx'), join(target, 'OptionLabel.tsx'));
  if (example) {
    cpSync(join(assets, example + '.tsx'), join(target, 'Report.tsx'));
  }
  if (example === 'performance') {
    cpSync(join(assets, 'performance'), join(target, 'performance'), { recursive: true });
    cpSync(
      join(assets, 'streaming', 'usePlayback.ts'),
      join(target, 'streaming', 'usePlayback.ts'),
    );
  }
  const manifest = {
    dependencies: {
      '@nkzw/design': 'latest',
      '@phosphor-icons/react': '^2.1.10',
      react: '^19.2.0',
      'react-dom': '^19.2.0',
    },
    devDependencies: { '@types/react': '^19', '@types/react-dom': '^19', 'vite-plus': '^1.12.0' },
    name: 'apollo-report',
    private: true,
    scripts: { build: 'node build.mjs', dev: 'vp dev --host 127.0.0.1' },
    type: 'module',
  };
  writeFileSync(join(target, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(
    'Created ' +
      target +
      '\nEdit Report.tsx, then run pnpm install and pnpm build in that directory.',
  );
}
if (import.meta.main) {
  createReport(process.argv.slice(2));
}
