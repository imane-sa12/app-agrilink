
package com.agrilink.agriculteur.controller;

import java.security.Principal;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.agrilink.agriculteur.dto.AgriculteurProfileResponse;
import com.agrilink.agriculteur.dto.UpdateAgriculteurProfileRequest;
import com.agrilink.agriculteur.service.AgriculteurProfileService;

@RestController
@RequestMapping("/api/agriculteur/profil")
@PreAuthorize("hasRole('AGRICULTEUR')")
public class AgriculteurProfileController {

    private final AgriculteurProfileService profileService;

    public AgriculteurProfileController(
            AgriculteurProfileService profileService) {
        this.profileService = profileService;
    }

    // GET : Consulter le profil et l'exploitation
    @GetMapping
    public AgriculteurProfileResponse consulterProfil(
            Principal principal) {

        return profileService.consulterProfil(
                principal.getName());
    }

    // PUT : Modifier le profil et l'exploitation
    @PutMapping
    public AgriculteurProfileResponse modifierProfil(
            Principal principal,
            @RequestBody UpdateAgriculteurProfileRequest request) {

        return profileService.modifierProfil(
                principal.getName(), request);
    }
}
