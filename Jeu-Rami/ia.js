// ==========================================
// LE GRAND JEU - Cerveau des IA (Belote & Coinche)
// Mémoire des cartes jouées, détection des coupes, jeu en équipe, enchères réalistes
// ==========================================
const IA = (() => {
    let vues = [];
    let vides = [new Set(), new Set(), new Set(), new Set()];

    const reset = () => { vues = []; vides = [0, 1, 2, 3].map(() => new Set()); };
    const noter = (j, carte, demandee) => {
        vues.push(carte);
        if (demandee && carte.couleur !== demandee) vides[j].add(demandee); // n'a pas fourni = n'a plus de cette couleur
    };
    const rang = (c, atout) => c.couleur === atout ? 100 + ordreAtout.indexOf(c.valeur) : ordreNormal.indexOf(c.valeur);
    const memeCarte = (a, b) => a.couleur === b.couleur && a.valeur === b.valeur;

    // Cartes que l'IA ne peut pas voir (ni jouées, ni dans sa main, ni sur la table)
    function inconnues(main, pli) {
        const connues = [...vues, ...main.filter(Boolean), ...pli.map(p => p.carte)];
        const r = [];
        for (const couleur of couleursBelote) for (const valeur of valeursBelote) {
            const c = { couleur, valeur };
            if (!connues.some(k => memeCarte(k, c))) r.push(c);
        }
        return r;
    }
    const estMaitre = (c, inc, atout) => !inc.some(u => u.couleur === c.couleur && rang(u, atout) > rang(c, atout));
    const alea = (n) => Math.floor(Math.random() * n);

    function choisir(x) {
        const { main, valides, pli, atout, joueurs, id, preneur, niveau } = x;
        if (valides.length === 1) return valides[0];
        if (niveau === 'facile' && Math.random() < 0.25) return valides[alea(valides.length)];

        const eq = joueurs[id].equipe;
        const memoire = niveau !== 'facile';
        const inc = memoire ? inconnues(main, pli) : [];
        const atoutsInc = inc.filter(c => c.couleur === atout).length;
        const pts = (i) => pointsCarte(main[i]);
        const rg = (i) => rang(main[i], atout);
        const estAtout = (i) => main[i].couleur === atout;
        const adversaires = [0, 1, 2, 3].filter(j => joueurs[j].equipe !== eq);
        const coupeRisquee = (couleur) => atoutsInc > 0 && adversaires.some(j => vides[j].has(couleur));
        const min = (arr, f) => arr.reduce((a, b) => f(b) < f(a) ? b : a);
        const max = (arr, f) => arr.reduce((a, b) => f(b) > f(a) ? b : a);

        // ---------- ON OUVRE LE PLI ----------
        if (pli.length === 0) {
            const attaque = preneur >= 0 && joueurs[preneur].equipe === eq;
            const atouts = valides.filter(estAtout);
            const maitres = memoire ? valides.filter(i => estMaitre(main[i], inc, atout)) : [];

            if (attaque && atouts.length && atoutsInc > 0 && memoire) {   // on purge les atouts adverses
                const mAtout = atouts.filter(i => maitres.includes(i));
                if (mAtout.length) return max(mAtout, rg);
                if (preneur === id && atouts.length >= 3) return max(atouts, rg);
            }
            const sures = maitres.filter(i => !estAtout(i) && !coupeRisquee(main[i].couleur));
            if (sures.length) return max(sures, pts);                      // on encaisse les maîtres
            const hors = valides.filter(i => !estAtout(i));
            const pool = hors.length ? hors : valides;
            // petite carte sans valeur, de préférence dans une couleur où notre partenaire peut couper
            const part = (id + 2) % 4;
            return min(pool, i => pts(i) * 10 + rg(i) - (vides[part].has(main[i].couleur) ? 25 : 0) + (estMaitre(main[i], inc, atout) ? 40 : 0));
        }

        // ---------- ON SUIT ----------
        const dem = pli[0].carte.couleur;
        const m = trouverMaitrePli(pli);
        const partenaireTient = joueurs[m.joueur].equipe === eq;
        const restants = 3 - pli.length;
        const apres = [];
        for (let k = 1; k <= restants; k++) apres.push((id + k) % 4);
        const advApres = apres.filter(j => joueurs[j].equipe !== eq);

        if (partenaireTient) {
            const sur = restants === 0 || (memoire && estMaitre(m.carte, inc, atout) &&
                (m.carte.couleur === atout || !advApres.some(j => vides[j].has(dem) && atoutsInc > 0)));
            if (sur) return max(valides, i => pts(i) - (estAtout(i) ? 8 : 0) - (rg(i) / 100)); // on charge le partenaire
            return min(valides, i => pts(i) * 10 + rg(i));                                       // sinon on garde nos points
        }

        // un adversaire est maître : peut-on le battre ?
        const gagnantes = valides.filter(i => trouverMaitrePli([...pli, { joueur: id, carte: main[i] }]).joueur === id);
        if (gagnantes.length) {
            return min(gagnantes, rg);   // on gagne avec la carte la plus faible possible
        }
        // impossible de gagner : on se défausse intelligemment (jamais d'atout / de maître si évitable)
        return min(valides, i => pts(i) * 10 + rg(i) + (estAtout(i) ? 100 : 0) + (memoire && estMaitre(main[i], inc, atout) ? 30 : 0));
    }

    // ---------- ESTIMATION D'UNE MAIN (points probables de l'équipe) ----------
    function force(main, couleur) {
        const at = main.filter(c => c && c.couleur === couleur);
        const a = (v) => at.some(c => c.valeur === v);
        let s = 15;
        if (a('valet')) s += 28;
        if (a('9')) s += a('valet') ? 24 : 18;
        if (a('as')) s += 11;
        if (a('10') && at.length >= 2) s += 9;
        if (a('roi')) s += 4;
        if (a('dame')) s += 3;
        if (a('roi') && a('dame')) s += 12;                    // belote
        s += Math.max(0, at.length - 1) * 6;                   // longueur d'atout
        for (const k of couleursBelote) {
            if (k === couleur) continue;
            const cs = main.filter(c => c && c.couleur === k);
            const as = cs.some(c => c.valeur === 'as');
            if (as) s += 10;
            if (cs.some(c => c.valeur === '10') && (as || cs.length >= 3)) s += 7;
            if (cs.length === 0 && at.length >= 2) s += 5;     // possibilité de couper
        }
        return s;
    }
    const bruit = (niveau) => (Math.random() - 0.5) * 2 * (niveau === 'facile' ? 8 : niveau === 'moyen' ? 4 : 0);
    const meilleure = (main) => couleursBelote.map(k => ({ k, s: force(main, k) })).sort((p, q) => q.s - p.s)[0];

    // Belote : prendre ou passer (5 cartes visibles)
    function choixPrise(main, { dernier, niveau, _seuil }) {
        const b = meilleure(main);
        const seuil = dernier ? 55 : 62;
        return b.s + bruit(niveau) >= (_seuil || seuil) ? b.k : null;
    }

    // Coinche : renvoie {valeur, couleur} ou null (passer)
    function choixEnchere(main, x) {
        const { enchereMax, couleurChoisie, preneur, id, joueurs, niveau } = x;
        const marge = niveau === 'difficile' ? -3 : niveau === 'moyen' ? 0 : 4;   // calibré par simulation : ~80 % de contrats réussis
        const partenaireOuvre = preneur !== -1 && joueurs[preneur].equipe === joueurs[id].equipe && preneur !== id;
        if (partenaireOuvre) {           // on soutient seulement si on apporte vraiment quelque chose
            const apport = force(main, couleurChoisie) - 15 + bruit(niveau);
            const pas = apport >= 70 ? 30 : apport >= 50 ? 20 : apport >= 30 ? 10 : 0;
            const v = enchereMax + pas;
            return pas && v <= 150 ? { valeur: v, couleur: couleurChoisie } : null;
        }
        const b = meilleure(main);
        const val = Math.floor((b.s + bruit(niveau) - marge) / 10) * 10;
        if (val < 80) return null;
        if (enchereMax === 0) return { valeur: Math.min(val, 120), couleur: b.k };
        const v = enchereMax + 10;
        return v <= val && v <= 160 ? { valeur: v, couleur: b.k } : null;
    }

    // Force défensive : ce que nos atouts et nos as retirent au contrat adverse (calibré par simulation)
    function defForce(main, couleur) {
        const at = main.filter(c => c && c.couleur === couleur), a = (v) => at.some(c => c.valeur === v);
        let d = 0;
        if (a('valet')) d += 34;
        if (a('9')) d += 26 + (a('valet') ? 8 : 0);
        if (a('as')) d += 9;
        if (a('10')) d += 6;
        if (a('roi')) d += 2;
        if (a('dame')) d += 2;
        if (at.length > 2) d += (at.length - 2) * 8;
        for (const k of couleursBelote) if (k !== couleur && main.some(c => c && c.couleur === k && c.valeur === 'as')) d += 10;
        return d;
    }
    // ≈ 60 % de contrats chutés à partir de 58 : on ne coinche que si c'est vraiment rentable
    function veutCoincher(main, { couleur, valeur, niveau }) {
        const seuil = (niveau === 'difficile' ? 58 : niveau === 'moyen' ? 64 : 74) + (valeur >= 250 ? 10 : 0);
        return defForce(main, couleur) + bruit(niveau) >= seuil;
    }
    // Surcoincher : seulement avec une main très largement au-dessus du contrat
    function veutSurcoincher(main, { couleur, valeur, niveau }) {
        if (niveau === 'facile') return false;
        return force(main, couleur) >= valeur + (niveau === 'difficile' ? 40 : 50);
    }

    // Ordre d'affichage de la main : on alterne rouge / noir autant que possible (♥ ♠ ♦ ♣...)
    function ordreCouleurs(main) {
        const rouge = (k) => k === 'coeur' || k === 'carreau';
        const presentes = couleursBelote.filter(k => main.some(c => c && c.couleur === k));
        const R = presentes.filter(rouge), N = presentes.filter(k => !rouge(k));
        const [A, B] = R.length >= N.length ? [R, N] : [N, R];
        const ordre = [];
        while (A.length || B.length) { if (A.length) ordre.push(A.shift()); if (B.length) ordre.push(B.shift()); }
        return ordre;
    }

    return { reset, noter, choisir, choixPrise, choixEnchere, veutCoincher, veutSurcoincher, defForce, ordreCouleurs };
})();
window.IA = IA;
