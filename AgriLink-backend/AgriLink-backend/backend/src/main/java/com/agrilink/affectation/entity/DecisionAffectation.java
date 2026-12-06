package com.agrilink.affectation.entity;

/**
 * Décision de l'expert sur une affectation (colonne DECISION de la table AFFECTATION).
 */
public enum DecisionAffectation {

    // L'expert a été sollicité, il n'a pas encore répondu.
    EN_ATTENTE,

    // L'expert a confirmé la prise en charge (RG13).
    CONFIRMEE,

    // L'expert a refusé (RG14 : on ne lui reproposera pas cette demande).
    REFUSEE,

    // L'expert n'a pas répondu dans le délai prévu.
    EXPIREE
}
