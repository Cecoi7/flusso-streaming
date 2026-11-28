// Lanterna — lingua dell'interfaccia. Ogni profilo ha la sua lingua (attributo "lingua" di PROFILO):
// cambiandola in "Lingua" (menu del profilo) menu, pulsanti, righe del catalogo, generi e player cambiano davvero.
// Titoli e trame restano nella lingua del catalogo; i sottotitoli dei film si scelgono nel player.

const DIZ = {
  it: {
    sg_recenti: 'Ricerche recenti', sg_cancella: 'Cancella', sg_popolari: 'I più cercati', sg_tutti: 'Tutti i risultati per «{0}»', sg_titoli: 'Titoli', sg_nessuno: 'Nessun titolo per «{0}»: premi Invio per cercare ovunque', sg_correlati: 'Esplora titoli correlati a:',
    miei: 'I miei film',
    dove_tit: 'Cerchi «{0}» e non è su Lanterna?', dove_btn: 'Dove guardarlo legalmente', dove_nota: 'Ti mostriamo su quali servizi è disponibile (RaiPlay, Netflix, Prime Video…), anche gratis.',
    home: 'Home', serie: 'Serie TV', film: 'Film', novita: 'Nuovi e popolari', bambini: 'Bambini', lista: 'La mia lista', cerca: 'Cerca',
    gestisci: 'Gestisci profili e immagine', account: 'Account', attivita: 'Attività', lingua: 'Lingua', esci: 'Esci da Lanterna',
    cerca_ph: 'Titoli, persone, generi', riproduci: 'Riproduci', altre_info: 'Altre info', riprendi: 'Riprendi', da: 'da', tutto: 'Tutto', sorprendimi: '🎲 Sorprendimi',
    continua: 'Continua a guardare per {0}', consigliato: 'Consigliato per te', top_film: 'Top 10 film in Italia oggi', top_serie: 'Top 10 serie TV', nuovi: 'Nuovi arrivi',
    prossimamente: 'Prossimamente su Lanterna', amati: 'I più amati dal pubblico di Lanterna', mondo: 'Dal mondo · in lingua originale', sfoglia: 'Sfoglia per genere',
    vedi_tutti: 'Vedi tutti i {0} ›', vedi_tutto: 'Vedi tutto ›', scegli_lingua: 'Scegli la lingua ›', nuovi_popolari: 'Nuovi e popolari ›', ricordamelo_l: 'Ricordamelo ›',
    tutte_lingue: '🌍 Tutte le lingue', generi: 'Generi', piu_visti: 'Più visti', piu_recenti: 'Più recenti', az: 'Dalla A alla Z', titoli: '{0} titoli', dal: 'Dal {0}',
    nuovo: 'Nuovo', chi: 'Chi vuole guardare Lanterna?', gestisci_p: 'Gestisci profili', fatto: 'Fatto', aggiungi_p: 'Aggiungi profilo',
    audio_sub: 'Audio e sottotitoli', audio: 'Audio', originale: 'originale', sottotitoli: 'Sottotitoli', disattivati: 'Disattivati', nessun_sub: 'Nessun sottotitolo disponibile per questo titolo',
    caricamento_video: 'Caricamento del video…', caricamento: 'Caricamento…', pubblicita: 'Pubblicità', film_tra: 'Il film inizia tra', senza_pub: 'Passa a un piano senza pubblicità',
    ep_successivo: 'Episodio successivo', errore_video: "Il video non si carica (rete lenta o server dell'Internet Archive occupato).", riprova: 'Riprova', tocca_avvia: 'Tocca il video per avviarlo',
    chiudi_player: 'Chiudi e salva la riproduzione', sub_caricamento: 'Sottotitoli in caricamento…', ricordamelo: 'Ricordamelo', ti_avviseremo: 'Ti avviseremo',
    avviso_on: 'Ti ricorderemo «{0}» il {1}', avviso_off: 'Promemoria tolto', lingua_ok: 'Lingua cambiata', in_arrivo: 'In arrivo il {0}', disponibile_tra: 'Tra {0} giorni',
    top10: 'Top 10', ita_yt: 'Film in italiano', per_decennio: 'Per decennio', decennio_sotto: 'Dal cinema muto agli anni Sessanta', tutti_guardano: 'Tutti stanno guardando', lingua_tit: 'Lingua', lingua_sotto: 'Scegli la lingua di Lanterna per il profilo {0}. Cambiano menu, pulsanti, righe e player.',
    lingua_audio: 'Audio dei film', lingua_audio_sotto: 'I film sono nella loro lingua originale: nel player scegli i sottotitoli quando ci sono.',
    bambini_tit: 'Lanterna Bambini', bambini_sotto: 'Solo titoli per tutti e 7+: niente horror, thriller o guerra.', cartoni: 'Cartoni animati', comiche: 'Comiche e risate', avventure: 'Avventure', tutti_bambini: 'Tutti i titoli per bambini',
    durata: 'Durata', paese: 'Paese', lingua_audio_k: 'Audio', sottotitoli_k: 'Sottotitoli', nel_catalogo: 'Nel catalogo dal', regia: 'Regia', generi_k: 'Generi', simili: 'Altri titoli simili',
    episodi: 'Episodi', stagione: 'Stagione {0}', scene: 'Scene', persone: 'Cast', la_mia_lista_btn: '＋ La mia lista', scegli: 'Scegli…', nuova_pl: '＋ Nuova lista…',
    risultati: 'Risultati', esplora: 'Esplora tutto il catalogo', nessun_ris: 'Nessun risultato. Prova a cambiare i filtri.', tutti_tipi: 'Tutti i tipi', tutti_generi: 'Tutti i generi', ogni_anno: 'Qualsiasi anno', ogni_eta: 'Qualsiasi età', ogni_lingua: 'Qualsiasi lingua',
    gratis: 'Gratis',
  },
  en: {
    sg_recenti: 'Recent searches', sg_cancella: 'Clear', sg_popolari: 'Top searches', sg_tutti: 'All results for “{0}”', sg_titoli: 'Titles', sg_nessuno: 'No titles for “{0}”: press Enter to search everywhere', sg_correlati: 'Explore titles related to:',
    miei: 'My videos',
    dove_tit: 'Looking for “{0}” and it is not on Lanterna?', dove_btn: 'Where to watch it legally', dove_nota: 'See which services have it (Netflix, Prime Video, free services…).',
    home: 'Home', serie: 'TV Shows', film: 'Movies', novita: 'New & Popular', bambini: 'Kids', lista: 'My List', cerca: 'Search',
    gestisci: 'Manage profiles & picture', account: 'Account', attivita: 'Viewing activity', lingua: 'Language', esci: 'Sign out of Lanterna',
    cerca_ph: 'Titles, people, genres', riproduci: 'Play', altre_info: 'More info', riprendi: 'Resume', da: 'from', tutto: 'All', sorprendimi: '🎲 Surprise me',
    continua: 'Continue watching for {0}', consigliato: 'Recommended for you', top_film: 'Top 10 movies in Italy today', top_serie: 'Top 10 TV shows', nuovi: 'New releases',
    prossimamente: 'Coming soon to Lanterna', amati: 'Most loved on Lanterna', mondo: 'World cinema · original language', sfoglia: 'Browse by genre',
    vedi_tutti: 'See all {0} ›', vedi_tutto: 'See all ›', scegli_lingua: 'Pick a language ›', nuovi_popolari: 'New & Popular ›', ricordamelo_l: 'Remind me ›',
    tutte_lingue: '🌍 All languages', generi: 'Genres', piu_visti: 'Most watched', piu_recenti: 'Newest', az: 'A to Z', titoli: '{0} titles', dal: 'From {0}',
    nuovo: 'New', chi: "Who's watching?", gestisci_p: 'Manage profiles', fatto: 'Done', aggiungi_p: 'Add profile',
    audio_sub: 'Audio & subtitles', audio: 'Audio', originale: 'original', sottotitoli: 'Subtitles', disattivati: 'Off', nessun_sub: 'No subtitles available for this title',
    caricamento_video: 'Loading video…', caricamento: 'Loading…', pubblicita: 'Ad', film_tra: 'Your movie starts in', senza_pub: 'Switch to an ad-free plan',
    ep_successivo: 'Next episode', errore_video: "The video won't load (slow network or Internet Archive server busy).", riprova: 'Retry', tocca_avvia: 'Tap the video to start',
    chiudi_player: 'Close and save', sub_caricamento: 'Loading subtitles…', ricordamelo: 'Remind me', ti_avviseremo: "We'll remind you",
    avviso_on: "We'll remind you about “{0}” on {1}", avviso_off: 'Reminder removed', lingua_ok: 'Language changed', in_arrivo: 'Coming {0}', disponibile_tra: 'In {0} days',
    top10: 'Top 10', ita_yt: 'Films dubbed in Italian', per_decennio: 'By decade', decennio_sotto: 'From silent cinema to the Sixties', tutti_guardano: "Everyone's watching", lingua_tit: 'Language', lingua_sotto: 'Choose the Lanterna language for profile {0}. Menus, buttons, rows and the player change.',
    lingua_audio: 'Movie audio', lingua_audio_sotto: 'Movies play in their original language: pick subtitles in the player when available.',
    bambini_tit: 'Lanterna Kids', bambini_sotto: 'Only titles rated All and 7+: no horror, thrillers or war.', cartoni: 'Cartoons', comiche: 'Comedy & laughs', avventure: 'Adventures', tutti_bambini: 'All kids titles',
    durata: 'Runtime', paese: 'Country', lingua_audio_k: 'Audio', sottotitoli_k: 'Subtitles', nel_catalogo: 'Added on', regia: 'Director', generi_k: 'Genres', simili: 'More like this',
    episodi: 'Episodes', stagione: 'Season {0}', scene: 'Scenes', persone: 'Cast', la_mia_lista_btn: '＋ My List', scegli: 'Choose…', nuova_pl: '＋ New list…',
    risultati: 'Results', esplora: 'Explore the whole catalogue', nessun_ris: 'No results. Try changing the filters.', tutti_tipi: 'All types', tutti_generi: 'All genres', ogni_anno: 'Any year', ogni_eta: 'Any age', ogni_lingua: 'Any language',
    gratis: 'Free',
  },
  fr: {
    sg_recenti: 'Recherches récentes', sg_cancella: 'Effacer', sg_popolari: 'Les plus recherchés', sg_tutti: 'Tous les résultats pour « {0} »', sg_titoli: 'Titres', sg_nessuno: 'Aucun titre pour « {0} »', sg_correlati: 'Découvrez des titres en rapport avec :',
    miei: 'Mes vidéos',
    dove_tit: 'Vous cherchez « {0} » ?', dove_btn: 'Où le regarder légalement', dove_nota: 'Découvrez sur quels services il est disponible.',
    home: 'Accueil', serie: 'Séries', film: 'Films', novita: 'Nouveautés les plus regardées', bambini: 'Jeunesse', lista: 'Ma liste', cerca: 'Rechercher',
    gestisci: 'Gérer les profils et l’image', account: 'Compte', attivita: 'Activité', lingua: 'Langue', esci: 'Se déconnecter de Lanterna',
    cerca_ph: 'Titres, personnes, genres', riproduci: 'Lecture', altre_info: 'Plus d’infos', riprendi: 'Reprendre', da: 'à', tutto: 'Tout', sorprendimi: '🎲 Surprenez-moi',
    continua: 'Reprendre avec le profil de {0}', consigliato: 'Recommandé pour vous', top_film: 'Top 10 des films en Italie aujourd’hui', top_serie: 'Top 10 des séries', nuovi: 'Nouveautés',
    prossimamente: 'Bientôt sur Lanterna', amati: 'Les préférés du public Lanterna', mondo: 'Cinéma du monde · en VO', sfoglia: 'Parcourir par genre',
    vedi_tutti: 'Voir les {0} ›', vedi_tutto: 'Tout voir ›', scegli_lingua: 'Choisir la langue ›', nuovi_popolari: 'Nouveautés ›', ricordamelo_l: 'Me le rappeler ›',
    tutte_lingue: '🌍 Toutes les langues', generi: 'Genres', piu_visti: 'Les plus vus', piu_recenti: 'Les plus récents', az: 'De A à Z', titoli: '{0} titres', dal: 'Dès le {0}',
    nuovo: 'Nouveau', chi: 'Qui est-ce ?', gestisci_p: 'Gérer les profils', fatto: 'Terminé', aggiungi_p: 'Ajouter un profil',
    audio_sub: 'Audio et sous-titres', audio: 'Audio', originale: 'original', sottotitoli: 'Sous-titres', disattivati: 'Désactivés', nessun_sub: 'Aucun sous-titre pour ce titre',
    caricamento_video: 'Chargement de la vidéo…', caricamento: 'Chargement…', pubblicita: 'Publicité', film_tra: 'Le film commence dans', senza_pub: 'Passer à une offre sans pub',
    ep_successivo: 'Épisode suivant', errore_video: 'La vidéo ne se charge pas (réseau lent ou serveur occupé).', riprova: 'Réessayer', tocca_avvia: 'Touchez la vidéo pour la lancer',
    chiudi_player: 'Fermer et enregistrer', sub_caricamento: 'Chargement des sous-titres…', ricordamelo: 'Me le rappeler', ti_avviseremo: 'Rappel activé',
    avviso_on: 'Nous vous rappellerons « {0} » le {1}', avviso_off: 'Rappel supprimé', lingua_ok: 'Langue modifiée', in_arrivo: 'Disponible le {0}', disponibile_tra: 'Dans {0} jours',
    top10: 'Top 10', ita_yt: 'Films en italien', per_decennio: 'Par décennie', decennio_sotto: 'Du muet aux années soixante', tutti_guardano: 'Tout le monde regarde', lingua_tit: 'Langue', lingua_sotto: 'Choisissez la langue de Lanterna pour le profil {0}.',
    lingua_audio: 'Audio des films', lingua_audio_sotto: 'Les films sont en VO : choisissez les sous-titres dans le lecteur.',
    bambini_tit: 'Lanterna Jeunesse', bambini_sotto: 'Uniquement des titres tous publics et 7+.', cartoni: 'Dessins animés', comiche: 'Comédies', avventure: 'Aventures', tutti_bambini: 'Tous les titres jeunesse',
    durata: 'Durée', paese: 'Pays', lingua_audio_k: 'Audio', sottotitoli_k: 'Sous-titres', nel_catalogo: 'Ajouté le', regia: 'Réalisation', generi_k: 'Genres', simili: 'Titres similaires',
    episodi: 'Épisodes', stagione: 'Saison {0}', scene: 'Scènes', persone: 'Distribution', la_mia_lista_btn: '＋ Ma liste', scegli: 'Choisir…', nuova_pl: '＋ Nouvelle liste…',
    risultati: 'Résultats', esplora: 'Tout le catalogue', nessun_ris: 'Aucun résultat.', tutti_tipi: 'Tous les types', tutti_generi: 'Tous les genres', ogni_anno: 'Toutes les années', ogni_eta: 'Tous âges', ogni_lingua: 'Toutes les langues',
    gratis: 'Gratuit',
  },
  es: {
    sg_recenti: 'Búsquedas recientes', sg_cancella: 'Borrar', sg_popolari: 'Lo más buscado', sg_tutti: 'Todos los resultados de «{0}»', sg_titoli: 'Títulos', sg_nessuno: 'Ningún título para «{0}»', sg_correlati: 'Explora títulos relacionados con:',
    miei: 'Mis vídeos',
    dove_tit: '¿Buscas «{0}» y no está en Lanterna?', dove_btn: 'Dónde verla legalmente', dove_nota: 'Descubre en qué servicios está disponible.',
    home: 'Inicio', serie: 'Series', film: 'Películas', novita: 'Novedades populares', bambini: 'Niños', lista: 'Mi lista', cerca: 'Buscar',
    gestisci: 'Administrar perfiles e imagen', account: 'Cuenta', attivita: 'Actividad', lingua: 'Idioma', esci: 'Cerrar sesión en Lanterna',
    cerca_ph: 'Títulos, personas, géneros', riproduci: 'Reproducir', altre_info: 'Más información', riprendi: 'Reanudar', da: 'desde', tutto: 'Todo', sorprendimi: '🎲 Sorpréndeme',
    continua: 'Seguir viendo para {0}', consigliato: 'Recomendado para ti', top_film: 'Top 10 películas en Italia hoy', top_serie: 'Top 10 series', nuovi: 'Novedades',
    prossimamente: 'Próximamente en Lanterna', amati: 'Lo más querido en Lanterna', mondo: 'Cine del mundo · versión original', sfoglia: 'Explorar por género',
    vedi_tutti: 'Ver los {0} ›', vedi_tutto: 'Ver todo ›', scegli_lingua: 'Elegir idioma ›', nuovi_popolari: 'Novedades ›', ricordamelo_l: 'Recordarme ›',
    tutte_lingue: '🌍 Todos los idiomas', generi: 'Géneros', piu_visti: 'Más vistos', piu_recenti: 'Más recientes', az: 'De la A a la Z', titoli: '{0} títulos', dal: 'Desde el {0}',
    nuovo: 'Nuevo', chi: '¿Quién está viendo?', gestisci_p: 'Administrar perfiles', fatto: 'Listo', aggiungi_p: 'Agregar perfil',
    audio_sub: 'Audio y subtítulos', audio: 'Audio', originale: 'original', sottotitoli: 'Subtítulos', disattivati: 'Desactivados', nessun_sub: 'No hay subtítulos para este título',
    caricamento_video: 'Cargando vídeo…', caricamento: 'Cargando…', pubblicita: 'Anuncio', film_tra: 'La película empieza en', senza_pub: 'Cambiar a un plan sin anuncios',
    ep_successivo: 'Siguiente episodio', errore_video: 'El vídeo no carga (red lenta o servidor ocupado).', riprova: 'Reintentar', tocca_avvia: 'Toca el vídeo para empezar',
    chiudi_player: 'Cerrar y guardar', sub_caricamento: 'Cargando subtítulos…', ricordamelo: 'Recordarme', ti_avviseremo: 'Te avisaremos',
    avviso_on: 'Te recordaremos «{0}» el {1}', avviso_off: 'Recordatorio eliminado', lingua_ok: 'Idioma cambiado', in_arrivo: 'Llega el {0}', disponibile_tra: 'En {0} días',
    top10: 'Top 10', ita_yt: 'Películas en italiano', per_decennio: 'Por década', decennio_sotto: 'Del cine mudo a los años sesenta', tutti_guardano: 'Todos están viendo', lingua_tit: 'Idioma', lingua_sotto: 'Elige el idioma de Lanterna para el perfil {0}.',
    lingua_audio: 'Audio de las películas', lingua_audio_sotto: 'Las películas están en versión original: elige subtítulos en el reproductor.',
    bambini_tit: 'Lanterna Niños', bambini_sotto: 'Solo títulos para todos y 7+.', cartoni: 'Dibujos animados', comiche: 'Comedias', avventure: 'Aventuras', tutti_bambini: 'Todos los títulos infantiles',
    durata: 'Duración', paese: 'País', lingua_audio_k: 'Audio', sottotitoli_k: 'Subtítulos', nel_catalogo: 'Añadido el', regia: 'Dirección', generi_k: 'Géneros', simili: 'Títulos similares',
    episodi: 'Episodios', stagione: 'Temporada {0}', scene: 'Escenas', persone: 'Reparto', la_mia_lista_btn: '＋ Mi lista', scegli: 'Elegir…', nuova_pl: '＋ Nueva lista…',
    risultati: 'Resultados', esplora: 'Todo el catálogo', nessun_ris: 'Sin resultados.', tutti_tipi: 'Todos los tipos', tutti_generi: 'Todos los géneros', ogni_anno: 'Cualquier año', ogni_eta: 'Cualquier edad', ogni_lingua: 'Cualquier idioma',
    gratis: 'Gratis',
  },
  de: {
    sg_recenti: 'Letzte Suchen', sg_cancella: 'Löschen', sg_popolari: 'Meistgesucht', sg_tutti: 'Alle Ergebnisse für „{0}“', sg_titoli: 'Titel', sg_nessuno: 'Keine Titel für „{0}“', sg_correlati: 'Ähnliche Titel entdecken:',
    miei: 'Meine Videos',
    dove_tit: 'Du suchst „{0}“?', dove_btn: 'Wo du ihn legal siehst', dove_nota: 'Zeigt, bei welchen Diensten er verfügbar ist.',
    home: 'Startseite', serie: 'Serien', film: 'Filme', novita: 'Neu und beliebt', bambini: 'Kinder', lista: 'Meine Liste', cerca: 'Suchen',
    gestisci: 'Profile und Bild verwalten', account: 'Konto', attivita: 'Aktivität', lingua: 'Sprache', esci: 'Von Lanterna abmelden',
    cerca_ph: 'Titel, Personen, Genres', riproduci: 'Abspielen', altre_info: 'Weitere Infos', riprendi: 'Fortsetzen', da: 'ab', tutto: 'Alle', sorprendimi: '🎲 Überrasch mich',
    continua: 'Weiterschauen für {0}', consigliato: 'Für dich empfohlen', top_film: 'Top 10 Filme in Italien heute', top_serie: 'Top 10 Serien', nuovi: 'Neuerscheinungen',
    prossimamente: 'Demnächst auf Lanterna', amati: 'Beliebt bei Lanterna', mondo: 'Weltkino · Originalsprache', sfoglia: 'Nach Genre stöbern',
    vedi_tutti: 'Alle {0} ansehen ›', vedi_tutto: 'Alle ansehen ›', scegli_lingua: 'Sprache wählen ›', nuovi_popolari: 'Neu und beliebt ›', ricordamelo_l: 'Erinnern ›',
    tutte_lingue: '🌍 Alle Sprachen', generi: 'Genres', piu_visti: 'Meistgesehen', piu_recenti: 'Neueste', az: 'A bis Z', titoli: '{0} Titel', dal: 'Ab {0}',
    nuovo: 'Neu', chi: 'Wer schaut gerade?', gestisci_p: 'Profile verwalten', fatto: 'Fertig', aggiungi_p: 'Profil hinzufügen',
    audio_sub: 'Audio & Untertitel', audio: 'Audio', originale: 'Original', sottotitoli: 'Untertitel', disattivati: 'Aus', nessun_sub: 'Keine Untertitel verfügbar',
    caricamento_video: 'Video wird geladen…', caricamento: 'Lädt…', pubblicita: 'Werbung', film_tra: 'Der Film beginnt in', senza_pub: 'Zu einem werbefreien Abo wechseln',
    ep_successivo: 'Nächste Folge', errore_video: 'Das Video lädt nicht (langsames Netz oder Server ausgelastet).', riprova: 'Erneut versuchen', tocca_avvia: 'Video antippen zum Starten',
    chiudi_player: 'Schließen und speichern', sub_caricamento: 'Untertitel werden geladen…', ricordamelo: 'Erinnern', ti_avviseremo: 'Wir erinnern dich',
    avviso_on: 'Wir erinnern dich an „{0}“ am {1}', avviso_off: 'Erinnerung entfernt', lingua_ok: 'Sprache geändert', in_arrivo: 'Ab {0}', disponibile_tra: 'In {0} Tagen',
    top10: 'Top 10', ita_yt: 'Filme auf Italienisch', per_decennio: 'Nach Jahrzehnt', decennio_sotto: 'Vom Stummfilm bis in die Sechziger', tutti_guardano: 'Alle schauen gerade', lingua_tit: 'Sprache', lingua_sotto: 'Wähle die Sprache von Lanterna für das Profil {0}.',
    lingua_audio: 'Filmton', lingua_audio_sotto: 'Filme laufen in Originalsprache: Untertitel im Player wählen.',
    bambini_tit: 'Lanterna Kinder', bambini_sotto: 'Nur Titel ohne Altersbeschränkung und ab 7.', cartoni: 'Zeichentrick', comiche: 'Komödien', avventure: 'Abenteuer', tutti_bambini: 'Alle Kindertitel',
    durata: 'Laufzeit', paese: 'Land', lingua_audio_k: 'Audio', sottotitoli_k: 'Untertitel', nel_catalogo: 'Hinzugefügt am', regia: 'Regie', generi_k: 'Genres', simili: 'Ähnliche Titel',
    episodi: 'Folgen', stagione: 'Staffel {0}', scene: 'Szenen', persone: 'Besetzung', la_mia_lista_btn: '＋ Meine Liste', scegli: 'Wählen…', nuova_pl: '＋ Neue Liste…',
    risultati: 'Ergebnisse', esplora: 'Gesamter Katalog', nessun_ris: 'Keine Ergebnisse.', tutti_tipi: 'Alle Arten', tutti_generi: 'Alle Genres', ogni_anno: 'Jedes Jahr', ogni_eta: 'Jedes Alter', ogni_lingua: 'Jede Sprache',
    gratis: 'Kostenlos',
  },
};
// nomi dei generi tradotti (id_genere → nome)
const DIZ_GENERI = {
  en: { 1: 'Drama', 2: 'Comedy', 3: 'Sci-fi', 4: 'Thriller', 5: 'Animation', 6: 'Horror', 7: 'Fantasy', 8: 'Adventure', 9: 'Silent film', 10: 'Western', 11: 'War', 12: 'Musical', 13: 'Romance', 14: 'Documentary', 15: 'Shorts' },
  fr: { 1: 'Drame', 2: 'Comédie', 3: 'Science-fiction', 4: 'Thriller', 5: 'Animation', 6: 'Horreur', 7: 'Fantastique', 8: 'Aventure', 9: 'Cinéma muet', 10: 'Western', 11: 'Guerre', 12: 'Comédie musicale', 13: 'Romance', 14: 'Documentaire', 15: 'Courts métrages' },
  es: { 1: 'Drama', 2: 'Comedia', 3: 'Ciencia ficción', 4: 'Suspense', 5: 'Animación', 6: 'Terror', 7: 'Fantasía', 8: 'Aventura', 9: 'Cine mudo', 10: 'Western', 11: 'Bélico', 12: 'Musical', 13: 'Romance', 14: 'Documental', 15: 'Cortometrajes' },
  de: { 1: 'Drama', 2: 'Komödie', 3: 'Science-Fiction', 4: 'Thriller', 5: 'Animation', 6: 'Horror', 7: 'Fantasy', 8: 'Abenteuer', 9: 'Stummfilm', 10: 'Western', 11: 'Krieg', 12: 'Musical', 13: 'Romantik', 14: 'Dokumentarfilm', 15: 'Kurzfilme' },
};
const LINGUE_UI = { it: 'Italiano', en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch' };
// lingua attuale: quella del profilo (o, prima dell'accesso, quella scelta nella pagina di login)
function linguaUI() {
  const p = typeof profiloCorr === 'function' ? profiloCorr() : null;
  const l = p ? p.lingua : (typeof stato !== 'undefined' && stato.lingua_ui) || 'it';
  return DIZ[l] ? l : 'it';
}
function T(k, ...arg) {
  const s = (DIZ[linguaUI()] || DIZ.it)[k] ?? DIZ.it[k] ?? k;
  return arg.length ? s.replace(/\{(\d)\}/g, (_, i) => arg[+i] ?? '') : s;
}
const nomeGenere = g => (DIZ_GENERI[linguaUI()] || {})[g.id_genere] || g.nome;
// testi fissi della pagina (menu, barra in alto): elementi con data-t18="chiave"
function traduciPagina() {
  document.documentElement.lang = linguaUI();
  document.querySelectorAll('[data-t18]').forEach(el => { el.textContent = T(el.dataset.t18); });
  const ci = document.getElementById('cerca-input'); if (ci) ci.placeholder = T('cerca_ph');
}
