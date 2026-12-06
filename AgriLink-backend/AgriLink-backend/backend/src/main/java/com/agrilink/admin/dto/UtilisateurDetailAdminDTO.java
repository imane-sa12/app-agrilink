
package com.agrilink.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.agrilink.auth.enums.StatutCompte;
import com.agrilink.auth.enums.ModeLocalisation;
import com.agrilink.auth.enums.StatutValidation;

public record UtilisateurDetailAdminDTO(

        Long idUtilisateur,
        String nom,
        String prenom,
        String email,
        String telephone,
        String role,
        StatutCompte statutCompte,
        LocalDateTime dateCreation,

        // Informations agriculteur
        String nomExploitation,
        BigDecimal superficie,
        ModeLocalisation modeLocalisation,
        String region,
        String province,
        String commune,
        String douar,
        BigDecimal latitude,
        BigDecimal longitude,
        String precisionLocalisation,

        // Informations expert
        String bio,
        StatutValidation statutValidation,
        Boolean disponible,
        Integer chargeActuelle,
        List<String> specialites

) {
}
