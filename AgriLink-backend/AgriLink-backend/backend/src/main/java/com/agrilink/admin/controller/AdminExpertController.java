
package com.agrilink.admin.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.agrilink.admin.dto.ExpertAdminDTO;
import com.agrilink.admin.service.AdminExpertService;

@RestController
@RequestMapping("/api/admin/experts")
@PreAuthorize("hasRole('ADMIN')")
public class AdminExpertController {

    private final AdminExpertService adminExpertService;

    public AdminExpertController(
            AdminExpertService adminExpertService) {
        this.adminExpertService = adminExpertService;
    }

    @GetMapping
    public ResponseEntity<List<ExpertAdminDTO>> listerExperts(
            @RequestParam(required = false) String statut,
            @RequestParam(required = false) Boolean disponible,
            @RequestParam(required = false, name = "q") String recherche) {

        return ResponseEntity.ok(
                adminExpertService.listerExperts(
                        statut, disponible, recherche));
    }
}
