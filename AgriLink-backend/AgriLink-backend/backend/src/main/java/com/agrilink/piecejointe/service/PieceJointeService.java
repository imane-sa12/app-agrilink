
package com.agrilink.piecejointe.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.repository.DemandeConsultationRepository;
import com.agrilink.piecejointe.dto.PieceJointeResponse;
import com.agrilink.piecejointe.entity.PieceJointe;
import com.agrilink.piecejointe.repository.PieceJointeRepository;
import com.agrilink.diagnostic.service.AccesDemandeService;

@Service
public class PieceJointeService {

	private static final long TAILLE_MAX = 5 * 1024 * 1024;

	private final PieceJointeRepository pieceJointeRepository;
	private final DemandeConsultationRepository demandeRepository;
	private final Path dossierUpload;
	private final AccesDemandeService accesDemandeService;

	public PieceJointeService(PieceJointeRepository pieceJointeRepository,
			DemandeConsultationRepository demandeRepository, AccesDemandeService accesDemandeService,
			@Value("${app.upload.dir:uploads}") String uploadDir) {

		this.pieceJointeRepository = pieceJointeRepository;
		this.demandeRepository = demandeRepository;
		this.accesDemandeService = accesDemandeService;
		this.dossierUpload = Path.of(uploadDir).toAbsolutePath().normalize();
	}

	private DemandeConsultation verifierProprietaire(Long idDemande, String email) {
		return demandeRepository.findByIdDemandeAndAgriculteurEmail(idDemande, email)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable."));
	}

	private String verifierImage(MultipartFile fichier) {

		if (fichier == null || fichier.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Veuillez sélectionner une image.");
		}

		if (fichier.getSize() > TAILLE_MAX) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La taille maximale autorisée est de 5 MB.");
		}

		try (InputStream input = fichier.getInputStream()) {
			byte[] header = input.readNBytes(12);

			if (header.length >= 3 && (header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8
					&& (header[2] & 0xFF) == 0xFF) {
				return "image/jpeg";
			}

			if (header.length >= 8 && (header[0] & 0xFF) == 0x89 && header[1] == 0x50 && header[2] == 0x4E
					&& header[3] == 0x47 && header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A
					&& header[7] == 0x0A) {
				return "image/png";
			}

			if (header.length >= 12 && header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46
					&& header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50) {
				return "image/webp";
			}

			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Le fichier doit être une image JPEG, PNG ou WEBP valide.");

		} catch (IOException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Impossible de lire le fichier envoyé.");
		}
	}

	/*
	 * Méthode commune : stocker une image et créer son enregistrement. Elle est
	 * utilisée par l'ajout classique et par les échanges.
	 */
	private PieceJointe enregistrerFichier(DemandeConsultation demande, MultipartFile fichier) {

		String typeMime = verifierImage(fichier);

		String nomOriginal = StringUtils
				.cleanPath(fichier.getOriginalFilename() == null ? "image" : fichier.getOriginalFilename());

		String extension = switch (typeMime) {
		case "image/jpeg" -> ".jpg";
		case "image/png" -> ".png";
		case "image/webp" -> ".webp";
		default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Format d'image non autorisé.");
		};

		Long idDemande = demande.getIdDemande();
		String nomStockage = UUID.randomUUID() + extension;

		Path dossierDemande = dossierUpload.resolve(String.valueOf(idDemande)).normalize();
		Path destination = dossierDemande.resolve(nomStockage).normalize();

		if (!destination.startsWith(dossierUpload)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chemin de fichier invalide.");
		}

		try {
			Files.createDirectories(dossierDemande);
			fichier.transferTo(destination);
		} catch (IOException exception) {
			throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Erreur lors du stockage de l'image.");
		}

		PieceJointe piece = new PieceJointe();
		piece.setNomOriginal(nomOriginal);
		piece.setNomStockage(nomStockage);
		piece.setCheminFichier(idDemande + "/" + nomStockage);
		piece.setTypeMime(typeMime);
		piece.setTaille(fichier.getSize());
		piece.setDemande(demande);

		try {
			return pieceJointeRepository.save(piece);
		} catch (RuntimeException exception) {
			try {
				Files.deleteIfExists(destination);
			} catch (IOException ignored) {
			}
			throw exception;
		}
	}

	// Ajout classique d'une image par l'agriculteur.
	@Transactional
	public PieceJointeResponse ajouter(Long idDemande, MultipartFile fichier, String email) {

		DemandeConsultation demande = verifierProprietaire(idDemande, email);
		return PieceJointeResponse.from(enregistrerFichier(demande, fichier));
	}

	/*
	 * Ajout d'une image à un échange. L'autorisation est vérifiée avant l'appel
	 * dans DiagnosticService.
	 */
	@Transactional
	public PieceJointe ajouterPourEchange(DemandeConsultation demande, MultipartFile fichier) {

		return enregistrerFichier(demande, fichier);
	}

	@Transactional(readOnly = true)
	public List<PieceJointeResponse> lister(Long idDemande, String email) {

		verifierProprietaire(idDemande, email);

		return pieceJointeRepository.findByDemande_IdDemandeOrderByDateAjoutDesc(idDemande).stream()
				.map(PieceJointeResponse::from).toList();
	}

	@Transactional(readOnly = true)
	public PieceJointe obtenir(Long idDemande, Long idPieceJointe, String email) {

		verifierProprietaire(idDemande, email);

		return pieceJointeRepository.findByIdPieceJointeAndDemande_IdDemande(idPieceJointe, idDemande)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pièce jointe introuvable."));
	}

	public Path obtenirChemin(PieceJointe piece) {

		Path chemin = dossierUpload.resolve(piece.getCheminFichier()).normalize();

		if (!chemin.startsWith(dossierUpload)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chemin de fichier invalide.");
		}

		return chemin;
	}

	@Transactional(readOnly = true)
	public PieceJointe obtenirAvecAcces(Long idDemande, Long idPieceJointe, String email, String role) {

		accesDemandeService.autoriserLecture(idDemande, email, role);

		return pieceJointeRepository.findByIdPieceJointeAndDemande_IdDemande(idPieceJointe, idDemande)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pièce jointe introuvable."));
	}
}
