
package com.agrilink.admin.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.agrilink.auth.enums.StatutCompte;
import com.agrilink.auth.enums.StatutValidation;

public record ExpertAdminDTO(
        Long idUtilisateur,
        String nom,
        String prenom,
        String email,
        String telephone,
        String bio,
        StatutCompte statutCompte,
        StatutValidation statutValidation,
        boolean disponible,
        Integer chargeActuelle,
        List<String> specialites,
        LocalDateTime dateCreation
) {
}
