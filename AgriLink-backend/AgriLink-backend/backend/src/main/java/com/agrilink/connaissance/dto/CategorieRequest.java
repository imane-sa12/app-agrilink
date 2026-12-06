package com.agrilink.connaissance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategorieRequest(@NotBlank @Size(max = 100) String libelle) {
}
