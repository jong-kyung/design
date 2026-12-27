// Medians from https://design.nakazawa.tech/report. Never interpolate recorded observations.
export const runs = [
  { delay: 900, first: 302, json: 906, last: 904 },
  { delay: 90, first: 302, json: 302, last: 302 },
];
export const ms = (value: number) => Math.round(value) + ' ms';
export function model(delay: number) {
  const end = Math.max(302, delay);
  return { delay, first: 302, json: end, last: end };
}
export function timings(delay: number) {
  const run = runs.find((row) => row.delay === delay);
  return { ...(run ?? model(delay)), measured: !!run };
}
