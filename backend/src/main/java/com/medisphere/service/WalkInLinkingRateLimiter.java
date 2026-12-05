package com.medisphere.service;

import com.medisphere.exception.TooManyRequestsException;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Thread-safe sliding-window rate limiter protecting walk-in patient record linking
 * against per-user brute-force enumeration without allowing cross-user lockout DoS
 * against another patient's patientCode.
 *
 * Deployment limitation: state is stored in single-JVM in-memory maps. Horizontal
 * multi-instance deployments require a shared external store (e.g., Redis or PostgreSQL table).
 */
@Component
public class WalkInLinkingRateLimiter {

    public static final int MAX_USER_FAILED_ATTEMPTS = 5;
    public static final int MAX_PER_USER_CODE_FAILED_ATTEMPTS = 5;
    public static final Duration WINDOW = Duration.ofMinutes(15);

    private final ConcurrentHashMap<UUID, Deque<Instant>> attemptsByUser = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Deque<Instant>> attemptsByUserAndCode = new ConcurrentHashMap<>();
    private final Clock clock;

    public WalkInLinkingRateLimiter() {
        this(Clock.systemUTC());
    }

    WalkInLinkingRateLimiter(Clock clock) {
        this.clock = clock;
    }

    /**
     * Verifies this authenticated caller has not exceeded the failed-attempt threshold.
     * Deliberately avoids a global unkeyed lock on patientCode so third-party attackers
     * cannot lock a legitimate patient out of their own walk-in record.
     */
    public void checkAllowed(UUID userId, String normalizedPatientCode) {
        Instant now = Instant.now(clock);
        if (userId != null && countRecentAttempts(attemptsByUser, userId, now) >= MAX_USER_FAILED_ATTEMPTS) {
            throw new TooManyRequestsException(
                    "Too many failed walk-in verification attempts. Please wait 15 minutes before trying again.");
        }
        String userCodeKey = buildUserCodeKey(userId, normalizedPatientCode);
        if (userCodeKey != null && countRecentAttempts(attemptsByUserAndCode, userCodeKey, now) >= MAX_PER_USER_CODE_FAILED_ATTEMPTS) {
            throw new TooManyRequestsException(
                    "Too many failed walk-in verification attempts for this record. Please wait 15 minutes before trying again.");
        }
    }

    /**
     * Records a failed walk-in verification attempt outside database transaction rollback.
     */
    public void recordFailure(UUID userId, String normalizedPatientCode) {
        Instant now = Instant.now(clock);
        if (userId != null) {
            appendAttempt(attemptsByUser, userId, now);
        }
        String userCodeKey = buildUserCodeKey(userId, normalizedPatientCode);
        if (userCodeKey != null) {
            appendAttempt(attemptsByUserAndCode, userCodeKey, now);
        }
    }

    /**
     * Clears tracked failed attempts for the verified caller once linking succeeds.
     */
    public void reset(UUID userId, String normalizedPatientCode) {
        if (userId != null) {
            attemptsByUser.remove(userId);
        }
        String userCodeKey = buildUserCodeKey(userId, normalizedPatientCode);
        if (userCodeKey != null) {
            attemptsByUserAndCode.remove(userCodeKey);
        }
    }

    public void clearAll() {
        attemptsByUser.clear();
        attemptsByUserAndCode.clear();
    }

    private String buildUserCodeKey(UUID userId, String normalizedPatientCode) {
        if (userId == null || normalizedPatientCode == null || normalizedPatientCode.isBlank()) {
            return null;
        }
        return userId + ":" + normalizedPatientCode.trim().toUpperCase();
    }

    private <K> int countRecentAttempts(ConcurrentHashMap<K, Deque<Instant>> store, K key, Instant now) {
        Instant cutoff = now.minus(WINDOW);
        final int[] count = {0};
        store.computeIfPresent(key, (ignored, timestamps) -> {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
                timestamps.pollFirst();
            }
            if (timestamps.isEmpty()) {
                return null;
            }
            count[0] = timestamps.size();
            return timestamps;
        });
        return count[0];
    }

    private <K> void appendAttempt(ConcurrentHashMap<K, Deque<Instant>> store, K key, Instant now) {
        Instant cutoff = now.minus(WINDOW);
        store.compute(key, (ignored, existing) -> {
            Deque<Instant> timestamps = existing != null ? existing : new ArrayDeque<>();
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
                timestamps.pollFirst();
            }
            timestamps.addLast(now);
            return timestamps;
        });
    }
}

