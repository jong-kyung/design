import { useStoredValue } from '../useStoredValue.js';

export const agents = [
  { label: 'Claude Code', prefix: '/', value: 'claude' },
  { label: 'Codex', prefix: '$', value: 'codex' },
  { label: 'OpenCode', prefix: '@', value: 'opencode' },
  { label: 'Pi', prefix: '/skill:', value: 'pi' },
] as const;

export function useAgent() {
  const [value, select] = useStoredValue('apollo-agent');
  const agent = agents.find((item) => item.value === value) ?? agents[0];
  return { agent, select };
}

export const skills = {
  design: {
    goal: 'Build a screen',
    request:
      'Build a print studio where I can pull a landscape apart by layer and put it back together.',
  },
  mockup: {
    description: 'Try the designs, choose a favorite and leave comments for your agent.',
    goal: 'Compare designs',
    request: 'Show me three ways to place dialogue in a strategy game set in a busy harbor.',
  },
  report: {
    description: 'Ask a question and test your agent’s recommendation in a working demo.',
    goal: 'Test an idea',
    request:
      'Show me when streaming makes a music dashboard faster, with a slider to slow down one panel.',
  },
};
export type Skill = keyof typeof skills;

export function skillPrompt(prefix: string, key: Skill) {
  const name = prefix + key;
  const { request } = skills[key];
  return { name, prompt: name + ' ' + request, request };
}
