/**
 * Parses duration strings like '15m', '1h', '7d' into seconds.
 * Supported units: s (seconds), m (minutes), h (hours), d (days)
 * Returns 15 minutes (900 seconds) as default if parsing fails.
 */
export function parseDurationToSeconds(duration: string): number {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) {
        return 15 * 60;
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
        case 's':
            return value;
        case 'm':
            return value * 60;
        case 'h':
            return value * 60 * 60;
        case 'd':
            return value * 60 * 60 * 24;
        default:
            return 15 * 60;
    }
}
