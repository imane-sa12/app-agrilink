
package com.agrilink.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.agrilink.auth.enums.StatutCompte;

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
        String region,
        String province,
        String commune,
        String douar
) {
}
