package com.agrilink.connaissance.dto;

import jakarta.validation.constraints.Size;

/** Motif facultatif (approbation, archivage). */
public record MotifRequest(@Size(max = 1000) String motif) {
}
