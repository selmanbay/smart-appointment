package com.smartappointment.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Runs {@code @Async} methods on Spring Boot's task executor (virtual threads). Appointment e-mails
 * use it so a request never waits for SMTP, and never holds its database connection while a second
 * one is borrowed for the notification record: under load that exhausted the pool (SRS P1, P2).
 */
@Configuration
@EnableAsync
public class AsyncConfig {}
