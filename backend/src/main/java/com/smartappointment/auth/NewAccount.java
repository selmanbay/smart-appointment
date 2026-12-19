package com.smartappointment.auth;

/** Who a new account is for; the e-mail is already in lower case. */
record NewAccount(
    String fullName, String email, String phone, UserRole role, Long organizationId) {}
