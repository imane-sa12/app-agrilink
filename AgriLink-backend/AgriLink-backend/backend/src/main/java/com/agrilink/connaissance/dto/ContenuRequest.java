package com.agrilink.connaissance.dto;

import com.agrilink.connaissance.enums.TypeContenu;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ContenuRequest(
        @NotBlank @Size(max = 200) String titre,
        @NotBlank @Size(max = 20000) String corps,
        @NotNull TypeContenu type,
        @NotNull Long categorieId) {
}
