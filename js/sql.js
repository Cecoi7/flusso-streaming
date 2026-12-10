// FlussoSQL (Lanterna) — un piccolo motore SQL scritto da zero, senza librerie.
// Esegue SELECT sulle tabelle dell'app (le stesse della pagina Database, compresi i dati
// creati dall'utente: riproduzioni, voti, playlist). Supporta:
//   SELECT [DISTINCT] … FROM … [AS] alias, [INNER | LEFT] JOIN … ON …, WHERE, GROUP BY, HAVING,
//   ORDER BY … [ASC|DESC], LIMIT n [OFFSET m], funzioni di aggregazione (COUNT, SUM, AVG, MIN, MAX,
//   COUNT(DISTINCT …)), subquery (IN, EXISTS, scalari, anche correlate), CASE WHEN, LIKE, BETWEEN,
//   IN (…), IS [NOT] NULL, operatori aritmetici, || e funzioni (ROUND, UPPER, LOWER, LENGTH,
//   COALESCE, IFNULL, ABS, YEAR, MONTH, SUBSTR, CONCAT, NOW).
// È a sola lettura: INSERT/UPDATE/DELETE vengono rifiutati con un messaggio.

const FlussoSQL = (() => {
  class ErroreSQL extends Error {
    constructor(msg, pos) { super(msg); this.pos = pos; this.name = 'ErroreSQL'; }
  }
  const KW = new Set(('SELECT DISTINCT FROM AS JOIN INNER LEFT OUTER ON WHERE GROUP BY HAVING ORDER ASC DESC LIMIT OFFSET ' +
    'AND OR NOT NULL IS IN LIKE BETWEEN EXISTS CASE WHEN THEN ELSE END TRUE FALSE CROSS ALL').split(' '));
  const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);

  // ---------------------------------------------------------------- tokenizer
  function tokenizza(src) {
    const t = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '-' && src[i + 1] === '-') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? src.length : j + 2; continue; }
      const start = i;
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) {
        while (i < src.length && /[0-9.]/.test(src[i])) i++;
        t.push({ tipo: 'num', v: parseFloat(src.slice(start, i)), s: start, e: i }); continue;
      }
      if (c === "'" || c === '"') {
        let v = ''; i++;
        while (i < src.length) {
          if (src[i] === c && src[i + 1] === c) { v += c; i += 2; continue; }
          if (src[i] === c) break;
          v += src[i++];
        }
        if (i >= src.length) throw new ErroreSQL('Stringa non chiusa: manca un apice di chiusura.', start);
        i++;
        t.push({ tipo: 'str', v, s: start, e: i }); continue;
      }
      if (c === '`') { const j = src.indexOf('`', i + 1); if (j < 0) throw new ErroreSQL('Nome tra ` non chiuso.', i); t.push({ tipo: 'id', v: src.slice(i + 1, j), s: i, e: j + 1 }); i = j + 1; continue; }
      if (/[A-Za-z_À-ÿ]/.test(c)) {
        while (i < src.length && /[A-Za-z0-9_À-ÿ]/.test(src[i])) i++;
        const w = src.slice(start, i), up = w.toUpperCase();
        t.push(KW.has(up) ? { tipo: 'kw', v: up, s: start, e: i } : { tipo: 'id', v: w, s: start, e: i }); continue;
      }
      const due = src.slice(i, i + 2);
      if (['<=', '>=', '<>', '!=', '||'].includes(due)) { t.push({ tipo: 'op', v: due === '!=' ? '<>' : due, s: i, e: i + 2 }); i += 2; continue; }
      if ('=<>+-*/%(),.;'.includes(c)) { t.push({ tipo: 'op', v: c, s: i, e: i + 1 }); i++; continue; }
      throw new ErroreSQL(`Carattere non riconosciuto: "${c}"`, i);
    }
    t.push({ tipo: 'fine', v: '', s: src.length, e: src.length });
    return t;
  }

  // ---------------------------------------------------------------- parser
  function parser(src) {
    const T = tokenizza(src); let p = 0;
    const vedi = (v, tipo) => { const t = T[p]; return (!tipo || t.tipo === tipo) && (v === undefined || t.v === v); };
    const kw = v => vedi(v, 'kw');
    const op = v => vedi(v, 'op');
    const prendi = () => T[p++];
    const aspetta = (v, tipo) => {
      if (!vedi(v, tipo)) throw new ErroreSQL(`Mi aspettavo ${v ? '"' + v + '"' : tipo} ma ho trovato ${T[p].tipo === 'fine' ? 'la fine della query' : '"' + (T[p].v) + '"'}.`, T[p].s);
      return prendi();
    };
    const nome = () => { if (T[p].tipo !== 'id') throw new ErroreSQL(`Mi aspettavo un nome di tabella o colonna, trovato "${T[p].v || 'fine'}".`, T[p].s); return prendi().v; };

    function select() {
      const s0 = T[p].s;
      aspetta('SELECT', 'kw');
      const q = { distinct: false, colonne: [], joins: [], groupBy: [], orderBy: [], limit: null, offset: 0 };
      if (kw('DISTINCT')) { prendi(); q.distinct = true; } else if (kw('ALL')) prendi();
      do {
        if (op('*')) { prendi(); q.colonne.push({ star: true }); continue; }
        if (T[p].tipo === 'id' && T[p + 1].v === '.' && T[p + 2].v === '*') { const t = prendi().v; prendi(); prendi(); q.colonne.push({ star: true, tabella: t }); continue; }
        const st = T[p].s, expr = espr(), en = T[p - 1].e;
        let alias = null;
        if (kw('AS')) { prendi(); alias = T[p].tipo === 'str' ? prendi().v : nome(); }
        else if (T[p].tipo === 'id') alias = prendi().v;
        q.colonne.push({ expr, alias, testo: src.slice(st, en) });
      } while (op(',') && prendi());
      if (kw('FROM')) {
        prendi();
        q.from = sorgente();
        for (;;) {
          if (op(',')) { prendi(); q.joins.push({ tipo: 'CROSS', ...sorgente(), on: null }); continue; }
          let tipo = null;
          if (kw('JOIN')) tipo = 'INNER';
          else if (kw('INNER') && T[p + 1].v === 'JOIN') { prendi(); tipo = 'INNER'; }
          else if (kw('CROSS') && T[p + 1].v === 'JOIN') { prendi(); tipo = 'CROSS'; }
          else if (kw('LEFT')) { prendi(); if (kw('OUTER')) prendi(); tipo = 'LEFT'; }
          if (!tipo) break;
          aspetta('JOIN', 'kw');
          const src2 = sorgente();
          let on = null;
          if (tipo !== 'CROSS') { aspetta('ON', 'kw'); on = espr(); }
          q.joins.push({ tipo, ...src2, on });
        }
      }
      if (kw('WHERE')) { prendi(); q.where = espr(); }
      if (kw('GROUP')) { prendi(); aspetta('BY', 'kw'); do q.groupBy.push(espr()); while (op(',') && prendi()); }
      if (kw('HAVING')) { prendi(); q.having = espr(); }
      if (kw('ORDER')) {
        prendi(); aspetta('BY', 'kw');
        do { const e = espr(); let desc = false; if (kw('ASC')) prendi(); else if (kw('DESC')) { prendi(); desc = true; } q.orderBy.push({ expr: e, desc }); } while (op(',') && prendi());
      }
      if (kw('LIMIT')) {
        prendi(); q.limit = aspetta(undefined, 'num').v;
        if (op(',')) { prendi(); q.offset = q.limit; q.limit = aspetta(undefined, 'num').v; }
        if (kw('OFFSET')) { prendi(); q.offset = aspetta(undefined, 'num').v; }
      }
      q.testo = src.slice(s0, T[p - 1].e);
      return q;
    }
    function sorgente() {
      const st = T[p].s;
      if (op('(')) { prendi(); const sub = select(); aspetta(')', 'op'); let alias; if (kw('AS')) prendi(); alias = nome(); return { sub, alias }; }
      const tabella = nome();
      let alias = tabella;
      if (kw('AS')) { prendi(); alias = nome(); } else if (T[p].tipo === 'id') alias = prendi().v;
      return { tabella, alias, pos: st };
    }
    // precedenza: OR < AND < NOT < confronto < additivo < moltiplicativo < unario < primario
    function espr() { return or(); }
    function or() { let a = and(); while (kw('OR')) { prendi(); a = { k: 'bin', op: 'OR', a, b: and() }; } return a; }
    function and() { let a = not(); while (kw('AND')) { prendi(); a = { k: 'bin', op: 'AND', a, b: not() }; } return a; }
    function not() { if (kw('NOT')) { prendi(); return { k: 'not', a: not() }; } return confronto(); }
    function confronto() {
      const a = additivo();
      if (T[p].tipo === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(T[p].v)) { const o = prendi().v; return { k: 'bin', op: o, a, b: additivo() }; }
      let neg = false;
      if (kw('NOT') && ['LIKE', 'IN', 'BETWEEN'].includes(T[p + 1].v)) { prendi(); neg = true; }
      if (kw('IS')) { prendi(); let n = false; if (kw('NOT')) { prendi(); n = true; } aspetta('NULL', 'kw'); return { k: 'isnull', a, neg: n }; }
      if (kw('LIKE')) { prendi(); return { k: 'like', a, b: additivo(), neg }; }
      if (kw('BETWEEN')) { prendi(); const lo = additivo(); aspetta('AND', 'kw'); return { k: 'between', a, lo, hi: additivo(), neg }; }
      if (kw('IN')) {
        prendi(); aspetta('(', 'op');
        if (kw('SELECT')) { const sub = select(); aspetta(')', 'op'); return { k: 'insub', a, sub, neg }; }
        const lista = []; do lista.push(espr()); while (op(',') && prendi());
        aspetta(')', 'op'); return { k: 'inlist', a, lista, neg };
      }
      return a;
    }
    function additivo() {
      let a = molt();
      while (op('+') || op('-') || op('||')) { const o = prendi().v; a = { k: 'bin', op: o, a, b: molt() }; }
      return a;
    }
    function molt() {
      let a = unario();
      while (op('*') || op('/') || op('%')) { const o = prendi().v; a = { k: 'bin', op: o, a, b: unario() }; }
      return a;
    }
    function unario() { if (op('-')) { prendi(); return { k: 'neg', a: unario() }; } if (op('+')) { prendi(); return unario(); } return primario(); }
    function primario() {
      const t = T[p];
      if (t.tipo === 'num') { prendi(); return { k: 'lit', v: t.v }; }
      if (t.tipo === 'str') { prendi(); return { k: 'lit', v: t.v }; }
      if (kw('NULL')) { prendi(); return { k: 'lit', v: null }; }
      if (kw('TRUE')) { prendi(); return { k: 'lit', v: true }; }
      if (kw('FALSE')) { prendi(); return { k: 'lit', v: false }; }
      if (kw('EXISTS')) { prendi(); aspetta('(', 'op'); const sub = select(); aspetta(')', 'op'); return { k: 'exists', sub }; }
      if (kw('CASE')) {
        prendi(); const c = { k: 'case', quando: [], altrimenti: null };
        if (!kw('WHEN')) c.base = espr();
        while (kw('WHEN')) { prendi(); const w = espr(); aspetta('THEN', 'kw'); c.quando.push([w, espr()]); }
        if (kw('ELSE')) { prendi(); c.altrimenti = espr(); }
        aspetta('END', 'kw'); return c;
      }
      if (op('(')) {
        prendi();
        if (kw('SELECT')) { const sub = select(); aspetta(')', 'op'); return { k: 'scalare', sub }; }
        const e = espr(); aspetta(')', 'op'); return e;
      }
      if (t.tipo === 'id') {
        prendi();
        if (op('(')) { // funzione
          prendi(); const f = t.v.toUpperCase(); const args = []; let distinct = false, star = false;
          if (AGG.has(f) && kw('DISTINCT')) { prendi(); distinct = true; }
          if (op('*')) { prendi(); star = true; }
          else if (!op(')')) { do args.push(espr()); while (op(',') && prendi()); }
          aspetta(')', 'op');
          return AGG.has(f) ? { k: 'agg', f, args, distinct, star, pos: t.s } : { k: 'fn', f, args, pos: t.s };
        }
        if (op('.')) { prendi(); return { k: 'col', tabella: t.v, nome: nome(), pos: t.s }; }
        return { k: 'col', nome: t.v, pos: t.s };
      }
      throw new ErroreSQL(t.tipo === 'fine' ? 'La query finisce troppo presto.' : `"${t.v}" non è valido in questo punto.`, t.s);
    }

    if (kw('INSERT') || ['INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER'].includes(String(T[0].v).toUpperCase()))
      throw new ErroreSQL('Il SQL Lab è in sola lettura: puoi usare solo SELECT. (I dati si modificano dall\'app: riproduci, vota, crea playlist.)', 0);
    const q = select();
    if (op(';')) prendi();
    if (T[p].tipo !== 'fine') throw new ErroreSQL(`Testo in più dopo la fine della query: "${T[p].v}".`, T[p].s);
    return q;
  }

  // ---------------------------------------------------------------- esecuzione
  const vero = v => v === true || (typeof v === 'number' && v !== 0) || (typeof v === 'string' && v !== '');
  const num = v => (typeof v === 'boolean' ? (v ? 1 : 0) : typeof v === 'string' && v.trim() !== '' && !isNaN(v) ? +v : v);
  function confronta(a, b) {
    if (a === null || a === undefined || b === null || b === undefined) return null;
    if (typeof a === 'boolean' || typeof b === 'boolean') { a = num(a); b = num(b); }
    if (typeof a === 'number' && typeof b === 'string' && !isNaN(b)) b = +b;
    if (typeof b === 'number' && typeof a === 'string' && !isNaN(a)) a = +a;
    if (typeof a === 'string' && typeof b === 'string') return a.localeCompare(b, 'it', { sensitivity: 'accent' });
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const ordina = (a, b) => (a === null || a === undefined) ? ((b === null || b === undefined) ? 0 : -1) : (b === null || b === undefined) ? 1 : confronta(a, b);

  function esegui(q, tabelle, esterno = null) {
    // contesto di una riga: { alias: rigaOggetto }, + schema per risolvere i nomi
    const schema = {};    // alias -> [colonne]
    const leggiTab = (nome, pos) => {
      const k = Object.keys(tabelle).find(t => t.toLowerCase() === nome.toLowerCase());
      if (!k) throw new ErroreSQL(`La tabella "${nome}" non esiste. Tabelle disponibili: ${Object.keys(tabelle).join(', ')}.`, pos);
      const righe = tabelle[k]();
      return { righe, colonne: righe.length ? Object.keys(righe[0]) : [] };
    };
    const sorgenti = [];
    if (q.from) sorgenti.push({ ...q.from, tipo: 'FROM' });
    sorgenti.push(...q.joins);
    const dati = sorgenti.map(s => {
      if (s.sub) { const r = esegui(s.sub, tabelle, esterno); const righe = r.righe.map(v => Object.fromEntries(r.colonne.map((c, i) => [c, v[i]]))); return { righe, colonne: r.colonne }; }
      return leggiTab(s.tabella, s.pos);
    });
    sorgenti.forEach((s, i) => {
      if (schema[s.alias]) throw new ErroreSQL(`L'alias "${s.alias}" è usato due volte: dai un alias diverso a una delle tabelle.`, s.pos);
      schema[s.alias] = dati[i].colonne;
    });

    const ctxBase = { righe: {}, schema, esterno };
    function valuta(e, ctx, gruppo) {
      switch (e.k) {
        case 'lit': return e.v;
        case 'col': return colonna(e, ctx);
        case 'neg': { const v = num(valuta(e.a, ctx, gruppo)); return v === null ? null : -v; }
        case 'not': { const v = valuta(e.a, ctx, gruppo); return v === null ? null : !vero(v); }
        case 'bin': {
          if (e.op === 'AND') { const a = valuta(e.a, ctx, gruppo); if (a !== null && !vero(a)) return false; const b = valuta(e.b, ctx, gruppo); if (b !== null && !vero(b)) return false; return a === null || b === null ? null : true; }
          if (e.op === 'OR') { const a = valuta(e.a, ctx, gruppo); if (a !== null && vero(a)) return true; const b = valuta(e.b, ctx, gruppo); if (b !== null && vero(b)) return true; return a === null || b === null ? null : false; }
          const a = valuta(e.a, ctx, gruppo), b = valuta(e.b, ctx, gruppo);
          if (e.op === '||') return a === null || b === null ? null : String(a) + String(b);
          if (['=', '<>', '<', '>', '<=', '>='].includes(e.op)) {
            const c = confronta(a, b); if (c === null) return null;
            return { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[e.op];
          }
          if (a === null || b === null) return null;
          const x = num(a), y = num(b);
          if (typeof x !== 'number' || typeof y !== 'number') throw new ErroreSQL(`Operazione "${e.op}" su un valore non numerico.`);
          if (e.op === '+') return x + y; if (e.op === '-') return x - y; if (e.op === '*') return x * y;
          if (e.op === '/') return y === 0 ? null : x / y; if (e.op === '%') return y === 0 ? null : x % y;
          return null;
        }
        case 'isnull': { const v = valuta(e.a, ctx, gruppo); const r = v === null || v === undefined; return e.neg ? !r : r; }
        case 'like': {
          const v = valuta(e.a, ctx, gruppo), pat = valuta(e.b, ctx, gruppo);
          if (v === null || pat === null) return null;
          const re = new RegExp('^' + String(pat).replace(/[.+^${}()|[\]\\*?]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'is');
          const r = re.test(String(v)); return e.neg ? !r : r;
        }
        case 'between': { const v = valuta(e.a, ctx, gruppo), lo = valuta(e.lo, ctx, gruppo), hi = valuta(e.hi, ctx, gruppo); const c1 = confronta(v, lo), c2 = confronta(v, hi); if (c1 === null || c2 === null) return null; const r = c1 >= 0 && c2 <= 0; return e.neg ? !r : r; }
        case 'inlist': { const v = valuta(e.a, ctx, gruppo); if (v === null) return null; const r = e.lista.some(x => confronta(v, valuta(x, ctx, gruppo)) === 0); return e.neg ? !r : r; }
        case 'insub': {
          const v = valuta(e.a, ctx, gruppo); if (v === null) return null;
          const r = esegui(e.sub, tabelle, ctx);
          if (r.colonne.length !== 1) throw new ErroreSQL('La subquery dopo IN deve restituire una sola colonna.');
          const ok = r.righe.some(rw => confronta(v, rw[0]) === 0); return e.neg ? !ok : ok;
        }
        case 'exists': return esegui(e.sub, tabelle, ctx).righe.length > 0;
        case 'scalare': {
          const r = esegui(e.sub, tabelle, ctx);
          if (r.colonne.length !== 1) throw new ErroreSQL('Una subquery usata come valore deve restituire una sola colonna.');
          if (r.righe.length > 1) throw new ErroreSQL('Una subquery usata come valore deve restituire al massimo una riga.');
          return r.righe.length ? r.righe[0][0] : null;
        }
        case 'case': {
          for (const [w, t] of e.quando) {
            const ok = e.base ? confronta(valuta(e.base, ctx, gruppo), valuta(w, ctx, gruppo)) === 0 : vero(valuta(w, ctx, gruppo));
            if (ok) return valuta(t, ctx, gruppo);
          }
          return e.altrimenti ? valuta(e.altrimenti, ctx, gruppo) : null;
        }
        case 'agg': {
          if (!gruppo) throw new ErroreSQL(`${e.f}() non si può usare nel WHERE: per filtrare sui gruppi usa HAVING.`, e.pos);
          if (e.star) return gruppo.length;
          let vals = gruppo.map(c => valuta(e.args[0], c, null)).filter(v => v !== null && v !== undefined);
          if (e.distinct) vals = [...new Map(vals.map(v => [typeof v + ':' + v, v])).values()];
          if (e.f === 'COUNT') return vals.length;
          if (!vals.length) return null;
          if (e.f === 'SUM') return vals.reduce((s, v) => s + num(v), 0);
          if (e.f === 'AVG') return vals.reduce((s, v) => s + num(v), 0) / vals.length;
          if (e.f === 'MIN') return vals.reduce((m, v) => (confronta(v, m) < 0 ? v : m));
          if (e.f === 'MAX') return vals.reduce((m, v) => (confronta(v, m) > 0 ? v : m));
          return null;
        }
        case 'fn': return funzione(e, e.args.map(a => valuta(a, ctx, gruppo)));
      }
      throw new ErroreSQL('Espressione non supportata.');
    }
    function colonna(e, ctx) {
      for (let c = ctx; c; c = c.esterno) {
        if (e.tabella) {
          const al = Object.keys(c.schema).find(a => a.toLowerCase() === e.tabella.toLowerCase());
          if (!al) continue;
          const col = c.schema[al].find(x => x.toLowerCase() === e.nome.toLowerCase());
          if (!col) throw new ErroreSQL(`La tabella "${al}" non ha la colonna "${e.nome}". Colonne: ${c.schema[al].join(', ')}.`, e.pos);
          const r = c.righe[al]; return r ? r[col] ?? null : null;
        }
        const trovati = Object.keys(c.schema).filter(a => c.schema[a].some(x => x.toLowerCase() === e.nome.toLowerCase()));
        if (trovati.length > 1) throw new ErroreSQL(`La colonna "${e.nome}" è ambigua: c'è in ${trovati.join(' e ')}. Scrivi ad esempio ${trovati[0]}.${e.nome}`, e.pos);
        if (trovati.length === 1) {
          const al = trovati[0], col = c.schema[al].find(x => x.toLowerCase() === e.nome.toLowerCase());
          const r = c.righe[al]; return r ? r[col] ?? null : null;
        }
        if (c.alias && e.nome in c.alias) return c.alias[e.nome];
      }
      if (e.tabella) throw new ErroreSQL(`"${e.tabella}" non è una tabella (o un alias) della query.`, e.pos);
      throw new ErroreSQL(`La colonna "${e.nome}" non esiste nelle tabelle della query.`, e.pos);
    }
    function funzione(e, a) {
      const f = e.f;
      const nul = a.some(v => v === null || v === undefined);
      switch (f) {
        case 'ROUND': return a[0] === null ? null : Math.round(num(a[0]) * 10 ** (a[1] ? num(a[1]) : 0)) / 10 ** (a[1] ? num(a[1]) : 0);
        case 'UPPER': return nul ? null : String(a[0]).toUpperCase();
        case 'LOWER': return nul ? null : String(a[0]).toLowerCase();
        case 'LENGTH': return nul ? null : String(a[0]).length;
        case 'ABS': return nul ? null : Math.abs(num(a[0]));
        case 'COALESCE': case 'IFNULL': return a.find(v => v !== null && v !== undefined) ?? null;
        case 'YEAR': return nul ? null : +String(a[0]).slice(0, 4);
        case 'MONTH': return nul ? null : +String(a[0]).slice(5, 7);
        case 'SUBSTR': case 'SUBSTRING': return nul ? null : String(a[0]).substr(num(a[1]) - 1, a[2] === undefined ? undefined : num(a[2]));
        case 'CONCAT': return nul ? null : a.map(String).join('');
        case 'NOW': return new Date().toISOString().slice(0, 19).replace('T', ' ');
      }
      throw new ErroreSQL(`Funzione sconosciuta: ${f}(). Disponibili: ROUND, UPPER, LOWER, LENGTH, ABS, COALESCE, IFNULL, YEAR, MONTH, SUBSTR, CONCAT, NOW e le aggregazioni COUNT, SUM, AVG, MIN, MAX.`, e.pos);
    }

    // 1) FROM + JOIN (nested loop; con ON a.x = b.y si usa un indice, così anche le tabelle grandi sono veloci)
    let righe = [{}];
    sorgenti.forEach((s, i) => {
      const tab = dati[i].righe, nuove = [];
      const on = s.on, mia = e => e && e.k === 'col' && e.tabella && e.tabella.toLowerCase() === s.alias.toLowerCase();
      const altra = e => e && e.k === 'col' && e.tabella && e.tabella.toLowerCase() !== s.alias.toLowerCase();
      let indice = null, esterna = null;
      if (on && on.k === 'bin' && on.op === '=' && ((mia(on.a) && altra(on.b)) || (mia(on.b) && altra(on.a)))) {
        const interna = mia(on.a) ? on.a : on.b; esterna = mia(on.a) ? on.b : on.a;
        indice = new Map();
        for (const x of tab) {
          const v = colonna(interna, { ...ctxBase, righe: { [s.alias]: x } });
          if (v === null || v === undefined) continue;
          const k = String(v); if (!indice.has(k)) indice.set(k, []); indice.get(k).push(x);
        }
      }
      for (const r of righe) {
        let trovata = false;
        if (indice) {
          const v = colonna(esterna, { ...ctxBase, righe: r });
          for (const x of (v === null || v === undefined ? [] : indice.get(String(v)) || [])) { nuove.push({ ...r, [s.alias]: x }); trovata = true; }
          if (s.tipo === 'LEFT' && !trovata) nuove.push({ ...r, [s.alias]: null });
          continue;
        }
        for (const x of tab) {
          const ctx = { ...ctxBase, righe: { ...r, [s.alias]: x } };
          if (!s.on || vero(valuta(s.on, ctx))) { nuove.push(ctx.righe); trovata = true; }
        }
        if (s.tipo === 'LEFT' && !trovata) nuove.push({ ...r, [s.alias]: null });
      }
      righe = nuove;
    });
    if (!sorgenti.length) righe = [{}];
    let ctxs = righe.map(r => ({ ...ctxBase, righe: r }));
    // 2) WHERE
    if (q.where) ctxs = ctxs.filter(c => vero(valuta(q.where, c)));
    // 3) colonne in uscita
    // c'è una funzione di aggregazione nell'espressione? (non si entra nelle subquery)
    const usaAgg = n => {
      if (!n || typeof n !== 'object' || !n.k) return false;
      if (n.k === 'agg') return true;
      return Object.values(n).some(v => Array.isArray(v)
        ? v.some(x => Array.isArray(x) ? x.some(usaAgg) : usaAgg(x))
        : usaAgg(v));
    };
    const raggruppa = q.groupBy.length > 0 || q.colonne.some(c => c.expr && usaAgg(c.expr)) || (q.having && usaAgg(q.having));
    const cols = [];
    for (const c of q.colonne) {
      if (c.star) {
        const alias = c.tabella ? Object.keys(schema).filter(a => a.toLowerCase() === c.tabella.toLowerCase()) : Object.keys(schema);
        if (c.tabella && !alias.length) throw new ErroreSQL(`"${c.tabella}" non è una tabella della query.`);
        alias.forEach(a => schema[a].forEach(col => cols.push({ nome: col, expr: { k: 'col', tabella: a, nome: col } })));
      } else cols.push({ nome: c.alias || (c.expr.k === 'col' ? c.expr.nome : c.testo.replace(/\s+/g, ' ')), expr: c.expr });
    }
    // GROUP BY può usare un alias della SELECT (come in MySQL): GROUP BY mese
    const esisteColonna = n => Object.values(schema).some(cs => cs.some(x => x.toLowerCase() === n.toLowerCase()));
    q.groupBy = q.groupBy.map(g => {
      if (g.k !== 'col' || g.tabella || esisteColonna(g.nome)) return g;
      const c = q.colonne.find(x => x.alias && x.alias.toLowerCase() === g.nome.toLowerCase());
      return c ? c.expr : g;
    });
    let uscita;  // [{ valori:[], ctx, gruppo }]
    if (raggruppa) {
      const gruppi = new Map();
      for (const c of ctxs) {
        const key = JSON.stringify(q.groupBy.map(g => valuta(g, c)));
        if (!gruppi.has(key)) gruppi.set(key, []);
        gruppi.get(key).push(c);
      }
      if (!q.groupBy.length && !gruppi.size) gruppi.set('[]', []);
      uscita = [...gruppi.values()].map(g => {
        const c0 = g[0] || { ...ctxBase, righe: {} };
        return { ctx: c0, gruppo: g, valori: cols.map(col => valuta(col.expr, c0, g)) };
      });
      if (q.having) uscita = uscita.filter(u => vero(valuta(q.having, { ...u.ctx, alias: Object.fromEntries(cols.map((c, i) => [c.nome, u.valori[i]])) }, u.gruppo)));
    } else {
      uscita = ctxs.map(c => ({ ctx: c, gruppo: null, valori: cols.map(col => valuta(col.expr, c)) }));
    }
    // 4) DISTINCT
    if (q.distinct) { const visti = new Set(); uscita = uscita.filter(u => { const k = JSON.stringify(u.valori); if (visti.has(k)) return false; visti.add(k); return true; }); }
    // 5) ORDER BY (accetta alias di colonna e numeri di posizione)
    if (q.orderBy.length) {
      const chiavi = uscita.map(u => q.orderBy.map(o => {
        if (o.expr.k === 'lit' && typeof o.expr.v === 'number') return u.valori[o.expr.v - 1];
        if (o.expr.k === 'col' && !o.expr.tabella) { const i = cols.findIndex(c => c.nome.toLowerCase() === o.expr.nome.toLowerCase()); if (i >= 0) return u.valori[i]; }
        return valuta(o.expr, { ...u.ctx, alias: Object.fromEntries(cols.map((c, i) => [c.nome, u.valori[i]])) }, u.gruppo);
      }));
      const idx = uscita.map((_, i) => i).sort((i, j) => {
        for (let k = 0; k < q.orderBy.length; k++) { const c = ordina(chiavi[i][k], chiavi[j][k]); if (c) return q.orderBy[k].desc ? -c : c; }
        return i - j;
      });
      uscita = idx.map(i => uscita[i]);
    }
    // 6) LIMIT / OFFSET
    if (q.limit !== null) uscita = uscita.slice(q.offset, q.offset + q.limit);
    else if (q.offset) uscita = uscita.slice(q.offset);
    return { colonne: cols.map(c => c.nome), righe: uscita.map(u => u.valori) };
  }

  function query(src, tabelle) {
    const t0 = performance.now();
    if (!src.trim()) throw new ErroreSQL('Scrivi una query, ad esempio: SELECT * FROM contenuto');
    const r = esegui(parser(src), tabelle);
    r.ms = performance.now() - t0;
    return r;
  }
  return { query, tokenizza, ErroreSQL, KW };
})();
