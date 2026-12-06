
package com.agrilink.agriculteur.dto;

import java.math.BigDecimal;

import com.agrilink.auth.entity.Agriculteur;
import com.agrilink.auth.enums.ModeLocalisation;

public class AgriculteurProfileResponse {

    private Long idUtilisateur;
    private String nom;
    private String prenom;
    private String email;
    private String telephone;

    private String nomExploitation;
    private BigDecimal superficie;
    private ModeLocalisation modeLocalisation;
    private String region;
    private String province;
    private String commune;
    private String douar;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String precisionLocalisation;

    public AgriculteurProfileResponse(Agriculteur agriculteur) {

        this.idUtilisateur = agriculteur.getIdUtilisateur();
        this.nom = agriculteur.getNom();
        this.prenom = agriculteur.getPrenom();
        this.email = agriculteur.getEmail();
        this.telephone = agriculteur.getTelephone();

        this.nomExploitation = agriculteur.getNomExploitation();
        this.superficie = agriculteur.getSuperficie();
        this.modeLocalisation = agriculteur.getModeLocalisation();
        this.region = agriculteur.getRegion();
        this.province = agriculteur.getProvince();
        this.commune = agriculteur.getCommune();
        this.douar = agriculteur.getDouar();
        this.latitude = agriculteur.getLatitude();
        this.longitude = agriculteur.getLongitude();
        this.precisionLocalisation =
                agriculteur.getPrecisionLocalisation();
    }

    public Long getIdUtilisateur() { return idUtilisateur; }
    public String getNom() { return nom; }
    public String getPrenom() { return prenom; }
    public String getEmail() { return email; }
    public String getTelephone() { return telephone; }

    public String getNomExploitation() { return nomExploitation; }
    public BigDecimal getSuperficie() { return superficie; }
    public ModeLocalisation getModeLocalisation() { return modeLocalisation; }
    public String getRegion() { return region; }
    public String getProvince() { return province; }
    public String getCommune() { return commune; }
    public String getDouar() { return douar; }
    public BigDecimal getLatitude() { return latitude; }
    public BigDecimal getLongitude() { return longitude; }
    public String getPrecisionLocalisation() {
        return precisionLocalisation;
    }
}
