package com.agrilink.affectation.dto;

import jakarta.validation.constraints.Size;

public record RefusAffectationRequest(@Size(max = 500) String motif) {
}
