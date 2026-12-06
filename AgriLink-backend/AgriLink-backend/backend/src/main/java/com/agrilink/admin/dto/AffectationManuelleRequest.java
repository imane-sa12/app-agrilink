package com.agrilink.admin.dto;

import jakarta.validation.constraints.NotNull;

public record AffectationManuelleRequest(@NotNull Long idExpert) {
}
