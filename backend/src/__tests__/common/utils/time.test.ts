import { parseDurationToSeconds } from '../../../app/common/utils';

describe('parseDurationToSeconds', () => {
    it('should parse seconds correctly', () => {
        expect(parseDurationToSeconds('30s')).toBe(30);
        expect(parseDurationToSeconds('1s')).toBe(1);
        expect(parseDurationToSeconds('120s')).toBe(120);
    });

    it('should parse minutes correctly', () => {
        expect(parseDurationToSeconds('15m')).toBe(15 * 60);
        expect(parseDurationToSeconds('1m')).toBe(60);
        expect(parseDurationToSeconds('30m')).toBe(30 * 60);
    });

    it('should parse hours correctly', () => {
        expect(parseDurationToSeconds('1h')).toBe(60 * 60);
        expect(parseDurationToSeconds('24h')).toBe(24 * 60 * 60);
        expect(parseDurationToSeconds('2h')).toBe(2 * 60 * 60);
    });

    it('should parse days correctly', () => {
        expect(parseDurationToSeconds('7d')).toBe(7 * 24 * 60 * 60);
        expect(parseDurationToSeconds('1d')).toBe(24 * 60 * 60);
        expect(parseDurationToSeconds('30d')).toBe(30 * 24 * 60 * 60);
    });

    it('should return default (15 minutes) for invalid formats', () => {
        const defaultValue = 15 * 60;
        expect(parseDurationToSeconds('')).toBe(defaultValue);
        expect(parseDurationToSeconds('invalid')).toBe(defaultValue);
        expect(parseDurationToSeconds('15')).toBe(defaultValue);
        expect(parseDurationToSeconds('m15')).toBe(defaultValue);
        expect(parseDurationToSeconds('15x')).toBe(defaultValue);
    });
});
