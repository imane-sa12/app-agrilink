
package com.agrilink.diagnostic.entity;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

import com.agrilink.auth.entity.Personne;
import com.agrilink.piecejointe.entity.PieceJointe;

import jakarta.persistence.*;

@Entity
@Table(name = "ECHANGE")
public class Echange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_echange")
    private Long idEchange;

    @Column(name = "message", nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "date_envoi", nullable = false, updatable = false)
    private LocalDateTime dateEnvoi;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_dossier", nullable = false)
    private DossierDiagnostic dossier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_auteur", nullable = false)
    private Personne auteur;

    @ManyToMany
    @JoinTable(
        name = "ECHANGE_PIECE_JOINTE",
        joinColumns = @JoinColumn(name = "id_echange"),
        inverseJoinColumns = @JoinColumn(name = "id_piece_jointe")
    )
    private Set<PieceJointe> piecesJointes = new HashSet<>();

    public Echange() {
    }

    @PrePersist
    void prePersist() {
        if (dateEnvoi == null) {
            dateEnvoi = LocalDateTime.now();
        }
    }

    public Long getIdEchange() {
        return idEchange;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public LocalDateTime getDateEnvoi() {
        return dateEnvoi;
    }

    public void setDateEnvoi(LocalDateTime dateEnvoi) {
        this.dateEnvoi = dateEnvoi;
    }

    public DossierDiagnostic getDossier() {
        return dossier;
    }

    public void setDossier(DossierDiagnostic dossier) {
        this.dossier = dossier;
    }

    public Personne getAuteur() {
        return auteur;
    }

    public void setAuteur(Personne auteur) {
        this.auteur = auteur;
    }

    public Set<PieceJointe> getPiecesJointes() {
        return piecesJointes;
    }

    public void ajouterPieceJointe(PieceJointe pieceJointe) {
        this.piecesJointes.add(pieceJointe);
    }
}
