package com.smartappointment.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Header and sign-in of the description springdoc generates from the controllers ({@code
 * /v3/api-docs}, the "Implemented" view of Swagger UI, ADR-0014). The bearer scheme has the
 * contract's name, so Swagger UI shows an Authorize button for the access token that {@code POST
 * /api/v1/auth/login} returns (ADR-0015).
 */
@Configuration
public class OpenApiConfig {

  /** Same name as {@code components.securitySchemes.bearerAuth} in api/openapi.yaml. */
  public static final String BEARER_SCHEME = "bearerAuth";

  static final String TITLE = "Smart Appointment API (implemented)";

  /** The contract version this code implements (api/openapi.yaml {@code info.version}). */
  static final String CONTRACT_VERSION = "0.1.0";

  private static final String DESCRIPTION =
      "Generated from the backend controllers. The contract is the other definition in the"
          + " selector (api/openapi.yaml). To try signed-in operations, call POST"
          + " /api/v1/auth/login, copy accessToken from the response and paste it under"
          + " Authorize.";

  @Bean
  OpenAPI implementedApi() {
    SecurityScheme bearer =
        new SecurityScheme()
            .type(SecurityScheme.Type.HTTP)
            .scheme("bearer")
            .bearerFormat("JWT")
            .description("The accessToken of POST /api/v1/auth/login, without 'Bearer '.");
    return new OpenAPI()
        .info(new Info().title(TITLE).version(CONTRACT_VERSION).description(DESCRIPTION))
        .components(new Components().addSecuritySchemes(BEARER_SCHEME, bearer))
        .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME));
  }
}
