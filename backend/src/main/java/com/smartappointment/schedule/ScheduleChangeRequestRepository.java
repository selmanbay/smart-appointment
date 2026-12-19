package com.smartappointment.schedule;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link ScheduleChangeRequest} (SRS Table 9). */
public interface ScheduleChangeRequestRepository
    extends JpaRepository<ScheduleChangeRequest, Long> {

  List<ScheduleChangeRequest> findByStaffIdInOrderByRequestedAtDescRequestIdDesc(
      Collection<Long> staffIds);

  /** SELECT ... FOR UPDATE: two decisions on the same request run one after the other. */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select r from ScheduleChangeRequest r where r.requestId = :requestId")
  Optional<ScheduleChangeRequest> findLockedById(@Param("requestId") Long requestId);
}
