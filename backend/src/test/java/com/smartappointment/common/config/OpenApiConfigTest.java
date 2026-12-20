package com.smartappointment.common.config;

import static org.assertj.core.api.Assertions.assertThat;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.junit.jupiter.api.Test;

class OpenApiConfigTest {

  private final OpenAPI openApi = new OpenApiConfig().implementedApi();

  @Test
  void namesTheApiWithTheContractVersion() {
    assertThat(openApi.getInfo().getTitle()).isEqualTo("Smart Appointment API (implemented)");
    assertThat(openApi.getInfo().getVersion()).isEqualTo("0.1.0");
  }

  @Test
  void offersTheContractsBearerSchemeForEveryOperation() {
    SecurityScheme bearer = openApi.getComponents().getSecuritySchemes().get("bearerAuth");

    assertThat(bearer.getType()).isEqualTo(SecurityScheme.Type.HTTP);
    assertThat(bearer.getScheme()).isEqualTo("bearer");
    assertThat(bearer.getBearerFormat()).isEqualTo("JWT");
    assertThat(openApi.getSecurity())
        .singleElement()
        .satisfies(requirement -> assertThat(requirement).containsKey("bearerAuth"));
  }
}
