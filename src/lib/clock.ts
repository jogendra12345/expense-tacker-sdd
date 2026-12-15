// The only source of "now" (ADR-0004). Tests replace it with a fake clock.
export function now(): Date {
  return new Date();
}
