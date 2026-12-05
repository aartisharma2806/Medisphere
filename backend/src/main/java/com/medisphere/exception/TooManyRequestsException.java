package com.medisphere.exception;

/**
 * Exception thrown when an authenticated user exceeds an operation rate limit.
 */
public class TooManyRequestsException extends RuntimeException {

    public TooManyRequestsException(String message) {
        super(message);
    }
}

