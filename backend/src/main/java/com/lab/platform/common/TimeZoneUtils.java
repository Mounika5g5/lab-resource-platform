package com.lab.platform.common;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Resolves caller timezone safely from request headers with a configurable platform fallback.
 */
public final class TimeZoneUtils {

    private TimeZoneUtils() {}

    public static ZoneId resolveZone(String requestedTimezone, String fallbackTimezone) {
        if (requestedTimezone != null && !requestedTimezone.trim().isEmpty()) {
            try {
                return ZoneId.of(requestedTimezone.trim());
            } catch (Exception ignored) {
                // Fall back to configured platform timezone
            }
        }
        try {
            return ZoneId.of(fallbackTimezone != null && !fallbackTimezone.isBlank() ? fallbackTimezone : "Asia/Kolkata");
        } catch (Exception ignored) {
            return ZoneId.of("Asia/Kolkata");
        }
    }

    public static LocalDateTime nowInZone(String requestedTimezone, String fallbackTimezone) {
        return LocalDateTime.now(resolveZone(requestedTimezone, fallbackTimezone));
    }
}
