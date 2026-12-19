package com.smartappointment.catalog;

/** A staff record with the name from its user account, read in one query. */
public record StaffAccountRow(Staff staff, String fullName) {}
