package com.agrilink.connaissance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProblemeResoluRequest(
        @NotNull Long demandeId,
        @NotBlank @Size(max = 200) String titre,
        @NotNull Long categorieId) {
}
