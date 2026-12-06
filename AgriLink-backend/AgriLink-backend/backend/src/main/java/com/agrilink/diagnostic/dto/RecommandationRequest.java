package com.agrilink.diagnostic.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RecommandationRequest(@NotBlank @Size(max = 10000) String contenu) {
}
