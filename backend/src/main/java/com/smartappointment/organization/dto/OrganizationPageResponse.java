package com.smartappointment.organization.dto;

import com.smartappointment.common.web.PageMetadata;
import java.util.List;

/** One page of organizations (contract: OrganizationPage, UC-16). */
public record OrganizationPageResponse(List<OrganizationResponse> content, PageMetadata page) {}
