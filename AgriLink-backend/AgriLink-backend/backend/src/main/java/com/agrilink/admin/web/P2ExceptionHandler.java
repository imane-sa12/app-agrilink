package com.agrilink.admin.web;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import jakarta.persistence.EntityNotFoundException;

/**
 * Transforme les erreurs "métier" en réponses HTTP claires, uniquement pour les
 * controllers de P2 (basePackages). Évite un code 500 quand une transition de
 * statut est interdite ou qu'un paramètre est invalide.
 */
@RestControllerAdvice(basePackages = {
        "com.agrilink.affectation", "com.agrilink.diagnostic",
        "com.agrilink.connaissance", "com.agrilink.admin" })
public class P2ExceptionHandler {

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> conflit(IllegalStateException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", java.util.Objects.toString(e.getMessage(), "Erreur")));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> requeteInvalide(IllegalArgumentException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", java.util.Objects.toString(e.getMessage(), "Erreur")));
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, String>> introuvable(EntityNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", java.util.Objects.toString(e.getMessage(), "Erreur")));
    }
}
