package com.smartappointment.auth;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Persistence for {@link AppUser} (SRS Table 9). */
public interface AppUserRepository extends JpaRepository<AppUser, Long> {

  Optional<AppUser> findByEmail(String email);

  boolean existsByEmail(String email);

  List<AppUser> findByOrganizationIdAndRole(Long organizationId, UserRole role);

  List<AppUser> findByOrganizationIdInAndRole(Collection<Long> organizationIds, UserRole role);
}
