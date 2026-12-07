package com.agrilink.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.agrilink.auth.service.AdminService;
import com.agrilink.auth.dto.ExpertEnAttenteDTO;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    // Consulter les experts en attente de validation
    @GetMapping("/experts/en-attente")
    public ResponseEntity<List<ExpertEnAttenteDTO>>
            consulterExpertsEnAttente() {

        return ResponseEntity.ok(
                adminService.consulterExpertsEnAttente());
    }

    // Valider un compte expert
    @PutMapping("/experts/{id}/valider")
    public ResponseEntity<String> validerExpert(
            @PathVariable Long id) {

        adminService.validerExpert(id);

        return ResponseEntity.ok(
                "Le compte expert a été validé avec succès.");
    }

    // Refuser un compte expert
    @PutMapping("/experts/{id}/refuser")
    public ResponseEntity<String> refuserExpert(
            @PathVariable Long id) {

        adminService.refuserExpert(id);

        return ResponseEntity.ok(
                "Le compte expert a été refusé.");
    }

    // Réexaminer un expert précédemment refusé et accepter son dossier.
    @PutMapping("/experts/{id}/reexaminer/valider")
    public ResponseEntity<String> reexaminerEtValiderExpert(
            @PathVariable Long id) {

        adminService.reexaminerExpertRefuse(id, true);

        return ResponseEntity.ok(
                "Le dossier de l'expert a été réexaminé et validé. Le compte est maintenant actif.");
    }

    // Réexaminer un expert précédemment refusé et maintenir le refus.
    @PutMapping("/experts/{id}/reexaminer/refuser")
    public ResponseEntity<String> reexaminerEtRefuserExpert(
            @PathVariable Long id) {

        adminService.reexaminerExpertRefuse(id, false);

        return ResponseEntity.ok(
                "Le réexamen est terminé : le refus est maintenu et le compte reste inactif.");
    }

    // Désactiver un compte
    @PutMapping("/comptes/{id}/desactiver")
    public ResponseEntity<String> desactiverCompte(
            @PathVariable Long id,
            Principal principal) {

        adminService.desactiverCompte(
                id, principal.getName());

        return ResponseEntity.ok(
                "Compte désactivé avec succès.");
    }

    // Réactiver un compte
    @PutMapping("/comptes/{id}/reactiver")
    public ResponseEntity<String> reactiverCompte(
            @PathVariable Long id) {

        adminService.reactiverCompte(id);

        return ResponseEntity.ok(
                "Compte réactivé avec succès.");
    }

    // Suspendre un compte
    @PutMapping("/comptes/{id}/suspendre")
    public ResponseEntity<String> suspendreCompte(
            @PathVariable Long id,
            Principal principal) {

        adminService.suspendreCompte(
                id, principal.getName());

        return ResponseEntity.ok(
                "Compte suspendu avec succès.");
    }

    // Lever la suspension
    @PutMapping("/comptes/{id}/lever-suspension")
    public ResponseEntity<String> leverSuspension(
            @PathVariable Long id) {

        adminService.leverSuspension(id);

        return ResponseEntity.ok(
                "Suspension levée avec succès.");
    }
}
