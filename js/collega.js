// Lanterna — PERSONA e PARTECIPA.
// I canali YouTube scrivono regista e interpreti come testo ("Klaus Kinski, George Martin").
// Qui quel testo diventa dati del database: ogni nome è una riga di PERSONA (una sola volta anche se compare
// in più titoli) e ogni coppia persona-titolo è una riga di PARTECIPA con il ruolo (regista | attore).
// Così dalla scheda di un film si arriva alla pagina dell'attore con tutti i suoi titoli su Lanterna.
(() => {
  const persone = new Map(); // nome completo in minuscolo -> riga di PERSONA
  const visti = new Set();   // per non inserire due volte la stessa riga di PARTECIPA
  const pulisci = n => n.replace(/\s*\([^)]*\)/g, '').replace(/^(?:e|and|con)\s+/i, '').replace(/[.;:]+$/, '').replace(/\s+/g, ' ').trim();
  const valido = n => n.length >= 4 && n.length <= 40 && /\s/.test(n) && !/\d|film|regia|cast|canale|youtube|http|sceneggiat|produz|musiche|voce/i.test(n);
  const persona = nome => {
    const k = nome.toLowerCase();
    if (!persone.has(k)) {
      // l'ultima parola è il cognome, il resto è il nome ("Jean-Luc Bideau" -> Jean-Luc / Bideau)
      const parti = nome.split(' ');
      const p = { id_persona: persone.size + 1, nome: parti.slice(0, -1).join(' '), cognome: parti[parti.length - 1], data_nascita: null, nazionalita: null };
      persone.set(k, p); DB.persona.push(p);
    }
    return persone.get(k);
  };
  const aggiungi = (c, testo, ruolo, max) => {
    if (!testo) return;
    testo.split(/,|\s+e\s+|\s*&\s*|\s*\/\s*/).map(pulisci).filter(valido).slice(0, max).forEach(nome => {
      const p = persona(nome), k = p.id_persona + '|' + c.id_contenuto + '|' + ruolo;
      if (visti.has(k)) return;
      visti.add(k);
      DB.partecipa.push({ id_persona: p.id_persona, id_contenuto: c.id_contenuto, ruolo, personaggio: null });
    });
  };
  for (const c of DB.contenuto) {
    if (c.esclusivo === undefined) c.esclusivo = false;
    aggiungi(c, c.regista, 'regista', 2);
    aggiungi(c, c.attori, 'attore', 6);
  }
})();
