package com.smartappointment.notification;

import com.smartappointment.auth.AccountInvitedEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * E-mails the temporary password of an account an owner or the system admin created (UC-11, UC-16,
 * ADR-0020), after the account has committed. The {@code notification} table only records
 * appointment notices (appt_id is required), so a failed send is logged instead; the account stays.
 */
@Component
class AccountInvitationListener {

  private static final Logger LOG = LoggerFactory.getLogger(AccountInvitationListener.class);

  private final NotificationSender notificationSender;

  AccountInvitationListener(NotificationSender notificationSender) {
    this.notificationSender = notificationSender;
  }

  @Async
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  public void onAccountInvited(AccountInvitedEvent event) {
    DeliveryResult result = notificationSender.send(compose(event));
    if (!result.isDelivered()) {
      LOG.warn("Invitation e-mail was not delivered: {}", result.providerResponse());
    }
  }

  static EmailMessage compose(AccountInvitedEvent event) {
    String body =
        """
        Hello %s,

        An account was created for you in Smart Appointment.

        E-mail: %s
        Temporary password: %s

        Sign in with this password.
        """
            .formatted(event.fullName(), event.email(), event.temporaryPassword());
    return new EmailMessage(event.email(), "Your Smart Appointment account", body);
  }
}
