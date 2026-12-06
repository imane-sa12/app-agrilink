
package com.agrilink.admin.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.agrilink.admin.service.AdminAgriculteurService;
import com.agrilink.auth.dto.AgriculteurAdminDTO;

@RestController
@RequestMapping("/api/admin/agriculteurs")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAgriculteurController {

    private final AdminAgriculteurService adminAgriculteurService;

    public AdminAgriculteurController(
            AdminAgriculteurService adminAgriculteurService) {
        this.adminAgriculteurService = adminAgriculteurService;
    }

    // GET : Liste des agriculteurs
    @GetMapping
    public ResponseEntity<List<AgriculteurAdminDTO>> listerAgriculteurs(

            @RequestParam(required = false, name = "q")
            String recherche,

            @RequestParam(required = false)
            String statut) {

        List<AgriculteurAdminDTO> agriculteurs =
                adminAgriculteurService.listerAgriculteurs(
                        recherche, statut);

        return ResponseEntity.ok(agriculteurs);
    }
}
