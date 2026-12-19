-- SRS P2: staff capacity is never exceeded. For each appointment's start, counts the active
-- appointments of that staff member running at that instant (the peak of overlapping intervals
-- is always at some start). Lists every overload; an empty result is a pass.
SELECT a.staff_id, a.start_time, count(*) AS running, s.capacity
FROM appointment a
JOIN appointment b
  ON b.staff_id = a.staff_id
 AND b.status <> 'CANCELLED'
 AND b.start_time <= a.start_time
 AND a.start_time < b.end_time
JOIN staff s ON s.staff_id = a.staff_id
WHERE a.status <> 'CANCELLED'
GROUP BY a.appt_id, a.staff_id, a.start_time, s.capacity
HAVING count(*) > s.capacity;
