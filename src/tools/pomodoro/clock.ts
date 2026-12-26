export const duration = { work: 25 * 60_000, rest: 5 * 60_000 };
export type Mode = keyof typeof duration;
export type Clock =
    | { state: 'ready'; mode: Mode }
    | { state: 'running'; mode: Mode; deadline: number }
    | { state: 'paused'; mode: Mode; remaining: number };

export function remaining(clock: Clock, now: number) {
    if (clock.state === 'ready') return duration[clock.mode];
    if (clock.state === 'paused') return clock.remaining;
    return Math.min(duration[clock.mode], Math.max(0, clock.deadline - now));
}
