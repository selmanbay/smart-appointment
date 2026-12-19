package com.smartappointment.common.web;

/**
 * Thrown by services when a request is well-formed JSON but its values do not fit together (an
 * empty update, an end before a start); mapped to 400.
 */
public class BadRequestException extends RuntimeException {

  public BadRequestException(String message) {
    super(message);
  }
}
