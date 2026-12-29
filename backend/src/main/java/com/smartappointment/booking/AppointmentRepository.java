package com.smartappointment.booking;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Appointment} (SRS Table 9). */
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

  /** A staff member's appointments in the given statuses that overlap [from, until). */
  @Query(
      "select a from Appointment a where a.staffId = :staffId and a.status in :statuses"
          + " and a.startTime < :until and a.endTime > :from order by a.startTime")
  List<Appointment> findOverlapping(
      @Param("staffId") Long staffId,
      @Param("statuses") Collection<AppointmentStatus> statuses,
      @Param("from") Instant from,
      @Param("until") Instant until);

  /** UC-9, UC-10: a staff member's appointments in the given statuses that have not ended. */
  List<Appointment> findByStaffIdAndStatusInAndEndTimeAfterOrderByStartTime(
      Long staffId, Collection<AppointmentStatus> statuses, Instant now);

  /** SELECT ... FOR UPDATE: a cancel and a reschedule of the same appointment run one at a time. */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select a from Appointment a where a.appointmentId = :appointmentId")
  Optional<Appointment> findLockedById(@Param("appointmentId") Long appointmentId);

  /** SRS 2.5 max_active_per_user: the same appointments that {@link #findUpcoming} lists. */
  long countByCustomerIdAndServiceIdAndStatusInAndEndTimeAfter(
      Long customerId, Long serviceId, Collection<AppointmentStatus> statuses, Instant now);

  /**
   * F10: every appointment of the organization whose scheduled start is in [from, until), whatever
   * its status. The service is joined by entity name, so booking reads no catalog repository.
   */
  @Query(
      "select a from Appointment a join Service sv on sv.serviceId = a.serviceId"
          + " where sv.organizationId = :organizationId"
          + " and a.startTime >= :from and a.startTime < :until order by a.startTime")
  List<Appointment> findStartingBetween(
      @Param("organizationId") Long organizationId,
      @Param("from") Instant from,
      @Param("until") Instant until);

  /** UC-6 upcoming: still active and not yet ended, nearest first. */
  @Query(
      "select a from Appointment a where a.customerId = :customerId and a.status in :active"
          + " and a.endTime > :now order by a.startTime asc, a.appointmentId asc")
  Page<Appointment> findUpcoming(
      @Param("customerId") Long customerId,
      @Param("active") Collection<AppointmentStatus> active,
      @Param("now") Instant now,
      Pageable pageable);

  /** UC-6 past: everything that is not upcoming, newest first. */
  @Query(
      "select a from Appointment a where a.customerId = :customerId"
          + " and (a.status not in :active or a.endTime <= :now)"
          + " order by a.startTime desc, a.appointmentId desc")
  Page<Appointment> findPast(
      @Param("customerId") Long customerId,
      @Param("active") Collection<AppointmentStatus> active,
      @Param("now") Instant now,
      Pageable pageable);
}
