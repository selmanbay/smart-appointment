package com.smartappointment.organization;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Organization} (SRS Table 9). */
public interface OrganizationRepository extends JpaRepository<Organization, Long> {

  String SEARCH_CONDITION =
      " where (cast(:isActive as boolean) is null or o.is_active = cast(:isActive as boolean))"
          + " and (cast(:pattern as text) is null or lower(o.name) like cast(:pattern as text)"
          + " or exists (select 1 from app_user u where u.org_id = o.org_id"
          + " and u.role = 'ORGANIZATION_OWNER'"
          + " and lower(u.full_name) like cast(:pattern as text)))";

  /**
   * UC-16: organizations whose name or owner's name matches {@code pattern} (null matches all), by
   * name. Native SQL, so the owner is read from app_user without depending on the auth feature.
   */
  @Query(
      value = "select o.* from organization o" + SEARCH_CONDITION + " order by o.name, o.org_id",
      countQuery = "select count(*) from organization o" + SEARCH_CONDITION,
      nativeQuery = true)
  Page<Organization> search(
      @Param("pattern") String pattern, @Param("isActive") Boolean isActive, Pageable pageable);
}
