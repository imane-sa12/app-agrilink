package com.agrilink.auth.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.agrilink.auth.enums.StatutCompte;
import com.agrilink.auth.enums.ModeLocalisation;

public record AgriculteurAdminDTO(
        Long idUtilisateur,
        String nom,
        String prenom,
        String email,
        String telephone,
        StatutCompte statutCompte,
        LocalDateTime dateCreation,

        String nomExploitation,
        BigDecimal superficie,
        ModeLocalisation modeLocalisation,
        String region,
        String province,
        String commune,
        String douar,
        BigDecimal latitude,
        BigDecimal longitude
) {
}