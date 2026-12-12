// ==========================================
// LE GRAND JEU - Compteur de parties + notation par étoiles
// Demande une note après 3 parties terminées (une seule fois, "Plus tard" reporte de 3 parties)
// ==========================================
(function () {
    const CLE = 'lgj_stats';
    const PARTIES_AVANT_AVIS = 3;
    // À REMPLACER par l'identifiant de ton appli une fois publiée sur Google Play
    const URL_PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.legrandjeu.cartes';

    const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } };
    const ecrire = (s) => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch (e) {} };

    function partieTerminee(jeu) {
        const s = lire();
        s.parties = (s.parties || 0) + 1;
        s.parJeu = s.parJeu || {};
        s.parJeu[jeu] = (s.parJeu[jeu] || 0) + 1;
        ecrire(s);
        const seuil = s.prochainAvis || PARTIES_AVANT_AVIS;
        if (!s.note && s.parties >= seuil) setTimeout(afficherAvis, 1500);
    }

    function afficherAvis() {
        if (document.getElementById('lgj-avis')) return;
        let note = 0;
        const fond = document.createElement('div');
        fond.id = 'lgj-avis';
        fond.innerHTML = `
            <div class="lgj-avis-box" role="dialog" aria-modal="true" aria-labelledby="lgj-avis-titre">
                <h2 id="lgj-avis-titre">Vous aimez Le Grand Jeu ?</h2>
                <p class="lgj-avis-sub">Vous avez joué 3 parties, votre avis compte beaucoup !</p>
                <div class="lgj-etoiles" role="radiogroup" aria-label="Note sur 5">
                    ${[1,2,3,4,5].map(n => `<button type="button" class="lgj-etoile" data-n="${n}" aria-label="${n} étoile${n>1?'s':''}">★</button>`).join('')}
                </div>
                <div id="lgj-avis-suite"></div>
                <button type="button" class="lgj-plus-tard" id="lgj-plus-tard">Plus tard</button>
            </div>`;
        document.body.appendChild(fond);

        const etoiles = fond.querySelectorAll('.lgj-etoile');
        const suite = fond.querySelector('#lgj-avis-suite');
        const colorer = (n) => etoiles.forEach(e => e.classList.toggle('on', +e.dataset.n <= n));

        etoiles.forEach(e => {
            e.addEventListener('mouseenter', () => colorer(+e.dataset.n));
            e.addEventListener('mouseleave', () => colorer(note));
            e.addEventListener('click', () => { note = +e.dataset.n; colorer(note); choisirNote(note); });
        });

        function choisirNote(n) {
            const s = lire(); s.note = n; ecrire(s);
            if (n >= 4) {
                suite.innerHTML = `<p>Merci ! 🎉 Un petit avis sur Google Play nous aiderait énormément.</p>
                    <button class="btn-action btn-vert" id="lgj-play">Noter sur Google Play</button>`;
                suite.querySelector('#lgj-play').onclick = () => { window.open(URL_PLAY_STORE, '_blank'); fermer(); };
                envoyer(n, '');
            } else {
                suite.innerHTML = `<p>Merci ! Dites-nous ce qu'on peut améliorer :</p>
                    <textarea id="lgj-commentaire" maxlength="500" rows="3" placeholder="Votre suggestion..."></textarea>
                    <button class="btn-action btn-vert" id="lgj-envoyer">Envoyer</button>`;
                suite.querySelector('#lgj-envoyer').onclick = () => {
                    envoyer(n, suite.querySelector('#lgj-commentaire').value.trim());
                    suite.innerHTML = '<p>Merci pour votre retour 🙏</p>';
                    setTimeout(fermer, 1500);
                };
            }
            fond.querySelector('#lgj-plus-tard').style.display = 'none';
        }

        fond.querySelector('#lgj-plus-tard').onclick = () => {
            const s = lire(); s.prochainAvis = (s.parties || 0) + PARTIES_AVANT_AVIS; ecrire(s); fermer();
        };
        function fermer() { fond.remove(); }
    }

    // Enregistre la note (Firestore si disponible, sinon silencieux)
    async function envoyer(note, commentaire) {
        try {
            const f = window.firebase;
            if (!f || !f.db) return;
            const id = 'avis_' + Date.now() + '_' + Math.floor(Math.random() * 1e4);
            await f.setDoc(f.doc(f.db, 'avis', id), { note, commentaire, parties: (lire().parties || 0), date: new Date().toISOString() });
        } catch (e) { console.log('Avis non envoyé', e); }
    }

    window.LGJ = { partieTerminee, afficherAvis };
})();
