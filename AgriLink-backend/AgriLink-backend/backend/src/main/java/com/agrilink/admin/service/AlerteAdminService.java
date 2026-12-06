package com.agrilink.admin.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agrilink.auth.repository.AdministrateurRepository;
import com.agrilink.notification.service.NotificationService;

/**
 * Envoie une notification à tous les administrateurs.
 * Utilisé par l'affectation (RG15) et la modération des contenus.
 */
@Service
public class AlerteAdminService {

    private final AdministrateurRepository administrateurRepository;
    private final NotificationService notificationService;

    public AlerteAdminService(AdministrateurRepository administrateurRepository,
            NotificationService notificationService) {
        this.administrateurRepository = administrateurRepository;
        this.notificationService = notificationService;
    }

    /**
     * @param type    nom d'une valeur de TypeNotification (module P1)
     * @param message texte affiché dans la notification
     */
    @Transactional
    public void alerterAdmins(String type, String message) {
        administrateurRepository.findAll()
                .forEach(a -> notificationService.notifier(a.getIdUtilisateur(), type, message));
    }
}
