package com.agrilink.connaissance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Motif obligatoire (refus, demande de modification) : l'expert doit comprendre pourquoi. */
public record MotifObligatoireRequest(@NotBlank @Size(max = 1000) String motif) {
}
