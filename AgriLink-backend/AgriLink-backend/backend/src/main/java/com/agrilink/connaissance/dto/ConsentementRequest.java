package com.agrilink.connaissance.dto;

import jakarta.validation.constraints.NotNull;

public record ConsentementRequest(@NotNull Boolean accepte) {
}
