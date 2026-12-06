
package com.agrilink.admin.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.agrilink.admin.dto.AdminStatistiquesDTO;
import com.agrilink.admin.service.AdminStatistiquesService;

@RestController
@RequestMapping("/api/admin/statistiques")
@PreAuthorize("hasRole('ADMIN')")
public class AdminStatistiquesController {

    private final AdminStatistiquesService statistiquesService;

    public AdminStatistiquesController(
            AdminStatistiquesService statistiquesService) {
        this.statistiquesService = statistiquesService;
    }

    @GetMapping
    public AdminStatistiquesDTO consulterStatistiques() {
        return statistiquesService.consulterStatistiques();
    }
}
