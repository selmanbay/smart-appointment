package com.smartappointment.schedule;

import com.smartappointment.schedule.dto.WeeklyHours;
import com.smartappointment.schedule.dto.WorkingHoursInput;
import com.smartappointment.schedule.dto.WorkingHoursResponse;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Writes working hours (UC-9, UC-12). The booking feature first checks that no booked appointment
 * falls outside the new hours (ADR-0020), so this service only validates and saves.
 */
@Service
public class WorkingHoursUpdateService {

  private final WorkingHoursRepository workingHoursRepository;

  WorkingHoursUpdateService(WorkingHoursRepository workingHoursRepository) {
    this.workingHoursRepository = workingHoursRepository;
  }

  /** 400 for a repeated day, an end before the start, or a break outside the hours. */
  public List<WeeklyHours> checkWeeklyHours(List<WorkingHoursInput> inputs) {
    return WorkingHoursRules.check(inputs);
  }

  /** The new week replaces the old one; a day that is not listed becomes a day off. */
  @Transactional(propagation = Propagation.MANDATORY)
  public List<WorkingHoursResponse> replaceWorkingHours(Long staffId, List<WeeklyHours> week) {
    workingHoursRepository.deleteByStaffId(staffId);
    workingHoursRepository.flush();
    for (WeeklyHours day : week) {
      WorkingHours workingHours =
          new WorkingHours(staffId, dayNumber(day.dayOfWeek()), day.start(), day.end());
      workingHours.setBreakStart(day.breakStart());
      workingHours.setBreakEnd(day.breakEnd());
      workingHoursRepository.save(workingHours);
    }
    return workingHoursRepository.findByStaffIdOrderByDayOfWeek(staffId).stream()
        .map(WorkingHoursMapping::toResponse)
        .toList();
  }

  /**
   * UC-10 approval: the day's shift becomes [start, end). A break that no longer fits inside is
   * dropped; a day off becomes a working day.
   */
  void applyShift(Long staffId, DayOfWeek dayOfWeek, LocalTime start, LocalTime end) {
    List<WorkingHours> rows =
        workingHoursRepository.findByStaffIdAndDayOfWeekOrderByStartTime(
            staffId, dayNumber(dayOfWeek));
    if (rows.isEmpty()) {
      workingHoursRepository.save(new WorkingHours(staffId, dayNumber(dayOfWeek), start, end));
      return;
    }
    WorkingHours workingHours = rows.getFirst();
    workingHours.setStartTime(start);
    workingHours.setEndTime(end);
    boolean isBreakInside =
        workingHours.getBreakStart() != null
            && !workingHours.getBreakStart().isBefore(start)
            && !workingHours.getBreakEnd().isAfter(end);
    if (!isBreakInside) {
      workingHours.setBreakStart(null);
      workingHours.setBreakEnd(null);
    }
  }

  private static short dayNumber(DayOfWeek dayOfWeek) {
    return (short) dayOfWeek.getValue();
  }
}
