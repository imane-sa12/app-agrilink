package com.agrilink.admin.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.agrilink.admin.service.AdminUtilisateurService;
import com.agrilink.auth.dto.UtilisateurAdminDTO;
import org.springframework.web.bind.annotation.PathVariable;
import com.agrilink.admin.dto.UtilisateurDetailAdminDTO;

@RestController
@RequestMapping("/api/admin/utilisateurs")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUtilisateurController {

	private final AdminUtilisateurService adminUtilisateurService;

	public AdminUtilisateurController(AdminUtilisateurService adminUtilisateurService) {

		this.adminUtilisateurService = adminUtilisateurService;
	}

	@GetMapping
	public ResponseEntity<List<UtilisateurAdminDTO>> listerUtilisateurs(

			@RequestParam(required = false) String role,

			@RequestParam(required = false) String statut,

			@RequestParam(required = false, name = "q") String recherche

	) {

		List<UtilisateurAdminDTO> utilisateurs = adminUtilisateurService.listerUtilisateurs(role, statut, recherche);

		return ResponseEntity.ok(utilisateurs);
	}

	@GetMapping("/{id}")
	public ResponseEntity<UtilisateurDetailAdminDTO> consulterDetailsUtilisateur(@PathVariable Long id) {

		return ResponseEntity.ok(adminUtilisateurService.consulterDetailsUtilisateur(id));
	}
 
}
