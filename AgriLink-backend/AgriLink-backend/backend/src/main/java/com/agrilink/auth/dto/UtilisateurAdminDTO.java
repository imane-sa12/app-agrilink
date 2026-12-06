package com.agrilink.auth.dto;

import java.time.LocalDateTime;

import com.agrilink.auth.enums.StatutCompte;

public record UtilisateurAdminDTO(

        Long idUtilisateur,

        String nom,

        String prenom,

        String email,

        String telephone,

        String role,

        StatutCompte statutCompte,

        LocalDateTime dateCreation

) {
}
