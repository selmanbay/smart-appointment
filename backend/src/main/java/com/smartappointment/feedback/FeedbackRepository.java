package com.smartappointment.feedback;

import com.smartappointment.feedback.dto.FeedbackRow;
import com.smartappointment.feedback.dto.RatedAppointment;
import com.smartappointment.feedback.dto.StaffAppointmentRating;
import com.smartappointment.feedback.dto.StaffRating;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Persistence for {@link Feedback} (SRS Table 9). Appointments, services and staff are joined by
 * entity name, so feedback does not depend on the booking package, which uses this feature for
 * staff ranking.
 */
public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

  String ROW =
      "select new com.smartappointment.feedback.dto.FeedbackRow(f.feedbackId, f.appointmentId,"
          + " sv.organizationId, u.fullName, sv.name, f.rating, f.comment, f.createdAt)";
  String JOINS =
      " from Feedback f join Appointment a on a.appointmentId = f.appointmentId"
          + " join Service sv on sv.serviceId = a.serviceId"
          + " join Staff s on s.staffId = a.staffId join AppUser u on u.userId = s.userId";
  String NEWEST_FIRST = " order by f.createdAt desc, f.feedbackId desc";

  Optional<Feedback> findByAppointmentId(Long appointmentId);

  boolean existsByAppointmentId(Long appointmentId);

  @Query(
      "select new com.smartappointment.feedback.dto.StaffRating(a.staffId, avg(f.rating))"
          + " from Feedback f join Appointment a on a.appointmentId = f.appointmentId"
          + " where a.staffId in :staffIds group by a.staffId")
  List<StaffRating> findMeanRatings(@Param("staffIds") Collection<Long> staffIds);

  /** F10: the ratings of the organization's appointments that start in [from, until). */
  @Query(
      "select new com.smartappointment.feedback.dto.StaffAppointmentRating(a.staffId, f.rating)"
          + " from Feedback f join Appointment a on a.appointmentId = f.appointmentId"
          + " join Service sv on sv.serviceId = a.serviceId"
          + " where sv.organizationId = :organizationId"
          + " and a.startTime >= :from and a.startTime < :until")
  List<StaffAppointmentRating> findRatingsStartingBetween(
      @Param("organizationId") Long organizationId,
      @Param("from") Instant from,
      @Param("until") Instant until);

  /** The appointment a customer wants to rate; empty when it does not exist. */
  @Query(
      "select new com.smartappointment.feedback.dto.RatedAppointment(a.appointmentId,"
          + " a.customerId, sv.organizationId,"
          + " case when a.status = com.smartappointment.booking.AppointmentStatus.COMPLETED"
          + " then true else false end)"
          + " from Appointment a join Service sv on sv.serviceId = a.serviceId"
          + " where a.appointmentId = :appointmentId")
  Optional<RatedAppointment> findRatedAppointment(@Param("appointmentId") Long appointmentId);

  @Query(ROW + JOINS + " where f.feedbackId = :feedbackId")
  Optional<FeedbackRow> findRow(@Param("feedbackId") Long feedbackId);

  @Query(
      value = ROW + JOINS + " where sv.organizationId = :organizationId" + NEWEST_FIRST,
      countQuery = "select count(f)" + JOINS + " where sv.organizationId = :organizationId")
  Page<FeedbackRow> findOrganizationRows(
      @Param("organizationId") Long organizationId, Pageable pageable);

  @Query(
      value =
          ROW
              + JOINS
              + " where sv.organizationId = :organizationId and a.staffId = :staffId"
              + NEWEST_FIRST,
      countQuery =
          "select count(f)"
              + JOINS
              + " where sv.organizationId = :organizationId and a.staffId = :staffId")
  Page<FeedbackRow> findStaffRows(
      @Param("organizationId") Long organizationId,
      @Param("staffId") Long staffId,
      Pageable pageable);
}
