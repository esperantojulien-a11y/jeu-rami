// ==========================================
// LE GRAND JEU - JUICE : sons synthétisés, particules, bannières, éventail de cartes
// Aucun fichier à ajouter : tout est généré par le navigateur.
// ==========================================
(function () {
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const J = window.JUICE = { muet: localStorage.getItem('lgj_muet') === '1', nouvelleDonne: false };
    const $ = (id) => document.getElementById(id);

    // ---------- SONS (WebAudio) ----------
    let ac = null;
    function audio() {
        if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
        if (ac && ac.state === 'suspended') ac.resume();
        return ac;
    }
    function ton(f, d = .15, type = 'sine', vol = .12, t0 = 0, f2) {
        const a = !J.muet && audio(); if (!a) return;
        const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
        o.type = type; o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02);
    }
    function souffle(d = .05, vol = .15) {
        const a = !J.muet && audio(); if (!a) return;
        const buf = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate), data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
        s.buffer = buf; f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = vol;
        s.connect(f).connect(g).connect(a.destination); s.start();
    }
    const S = J.sons = {
        carte() { souffle(.05, .18); ton(140, .08, 'triangle', .15, 0, 70); },
        donne() { souffle(.03, .1); },
        pli() { ton(660, .12, 'triangle', .12); ton(880, .18, 'triangle', .12, .08); },
        annonce() { [523, 659, 784, 1047].forEach((f, i) => ton(f, .25, 'triangle', .12, i * .09)); },
        belote() { ton(988, .5, 'sine', .12); ton(1318, .6, 'sine', .08, .05); },
        gagne() { [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, .4, 'triangle', .13, i * .12)); },
        perd() { [392, 330, 262, 196].forEach((f, i) => ton(f, .45, 'sawtooth', .07, i * .18)); }
    };
    const vib = (p) => { if (!J.muet && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

    // ---------- PARTICULES ----------
    let cv, cx, parts = [], raf = 0;
    function canvas() {
        if (cv) return;
        cv = document.createElement('canvas'); cv.id = 'lgj-fx'; document.body.appendChild(cv); cx = cv.getContext('2d');
        const r = () => { cv.width = innerWidth; cv.height = innerHeight; }; r(); addEventListener('resize', r);
    }
    function burst(x, y, n, v, life, cols) {
        if (reduit) return; canvas();
        cols = cols || ['#f1c40f', '#e74c3c', '#3498db', '#2ecc71', '#ffffff'];
        for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * v, vy: -Math.random() * v * .9 - 2, r: 3 + Math.random() * 4,
            c: cols[Math.floor(Math.random() * cols.length)], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: life + Math.random() * 20 });
        if (!raf) raf = requestAnimationFrame(boucle);
    }
    function boucle() {
        cx.clearRect(0, 0, cv.width, cv.height);
        parts = parts.filter(p => p.life > 0);
        parts.forEach(p => {
            p.vy += .18; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
            cx.globalAlpha = Math.min(1, p.life / 30); cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
            cx.fillStyle = p.c; cx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); cx.restore();
        });
        raf = parts.length ? requestAnimationFrame(boucle) : 0;
        if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
    }
    const OR = ['#f1c40f', '#fff6b0', '#ffffff'];
    const centre = () => { const z = $('zone-pli'); const r = z ? z.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    J.confettis = () => { [.25, .5, .75].forEach((p, i) => setTimeout(() => burst(innerWidth * p, innerHeight * .35, 90, 18, 130), i * 220)); };
    J.secousse = () => { if (reduit) return; document.body.classList.add('fx-shake'); setTimeout(() => document.body.classList.remove('fx-shake'), 500); };

    // ---------- TEXTES FLOTTANTS & BANNIÈRES ----------
    const DIR = { Vous: [0, 105], Gauche: [-130, 0], Partenaire: [0, -105], Droite: [130, 0] };
    function pop(txt, nom, nous) {
        const c = centre(), d = DIR[nom] || [0, 0], e = document.createElement('div');
        e.className = 'fx-pop ' + (nous ? 'nous' : 'eux'); e.textContent = txt;
        e.style.left = (c.x + d[0]) + 'px'; e.style.top = (c.y + d[1]) + 'px';
        document.body.appendChild(e); setTimeout(() => e.remove(), 1300);
    }
    J.pli = (nom, pts) => {
        const nous = (nom === 'Vous' || nom === 'Partenaire'), c = centre(), d = DIR[nom] || [0, 0];
        pop('+' + pts, nom, nous); S.pli(); vib(pts >= 30 ? [20, 30, 20] : 15);
        burst(c.x + d[0], c.y + d[1], pts >= 30 ? 40 : 18, 7, 45, OR);
    };
    let file = [], occupe = false;
    function lire() {
        if (occupe || !file.length) return; occupe = true;
        const [titre, sous, cls] = file.shift(), b = document.createElement('div');
        b.className = 'fx-banniere ' + (cls || ''); b.innerHTML = `<h2>${titre}</h2>${sous ? `<p>${sous}</p>` : ''}`;
        document.body.appendChild(b); const c = centre(); burst(c.x, c.y, 35, 9, 50, OR);
        setTimeout(() => b.remove(), 1500); setTimeout(() => { occupe = false; lire(); }, 1250);
    }
    J.banniere = (titre, sous, cls) => { if (file.length > 3) file.shift(); file.push([titre, sous, cls]); lire(); };

    // ---------- INTERCEPTION DES TOASTS DU JEU ----------
    addEventListener('load', () => {
        const orig = window.afficherToast; if (typeof orig !== 'function') return;
        window.afficherToast = function (m) {
            const t = String(m).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); let r;
            if (/distribue\./.test(t)) J.nouvelleDonne = true;
            if ((r = t.match(/^(.+?) remporte le pli \((\d+) pts\)/))) return J.pli(r[1], +r[2]);
            if (/REBELOTE/.test(t)) { S.belote(); vib(30); return J.banniere('REBELOTE !', '+20 pts', 'or'); }
            if (/BELOTE/.test(t)) { S.belote(); return J.banniere('BELOTE !', t.split(':')[0], 'or'); }
            if (/Dix de Der/.test(t)) { S.annonce(); return J.banniere('DIX DE DER', '+10 pts', 'or'); }
            if ((r = t.match(/^Annonces : \+(\d+) pts\s*(.*)$/))) { S.annonce(); vib([30, 40, 30]); return J.banniere('ANNONCE +' + r[1], r[2], 'or'); }
            if ((r = t.match(/^(.+?) annonce :\s*(.+)$/))) { S.annonce(); return J.banniere(r[1] + ' annonce', r[2], 'eux'); }
            if ((r = t.match(/^Contrat : (\d+) au (\S+) par (.+)$/))) { S.annonce(); return J.banniere('CONTRAT ' + r[1] + ' ' + r[2], r[3], 'or'); }
            return orig.apply(this, arguments);
        };
    });

    // ---------- OBSERVATEURS ----------
    function observer(id, opts, fn) { const el = $(id); if (el) new MutationObserver(fn).observe(el, opts); }
    function init() {
        // cartes posées : son + vibration
        observer('zone-pli', { childList: true }, (muts) => { if (muts.some(m => m.addedNodes.length)) { S.carte(); vib(8); } });

        // main en éventail + distribution animée
        ['main-belote', 'main-coinche'].forEach(id => {
            const el = $(id); if (!el) return; let dernier = 0;
            new MutationObserver(() => {
                const k = [...el.children].filter(c => c.tagName === 'IMG'), n = k.length, neuf = J.nouvelleDonne || n > dernier;
                k.forEach((c, i) => {
                    const t = n > 1 ? i / (n - 1) * 2 - 1 : 0;
                    c.style.rotate = (t * Math.min(12, n * 1.8)).toFixed(1) + 'deg';
                    c.style.translate = '0 ' + (t * t * 10).toFixed(1) + 'px';
                    if (neuf && !reduit) c.style.animation = `lgj-donne .45s ${i * 70}ms cubic-bezier(.2,.9,.3,1.2) both`;
                });
                if (neuf && n) { S.donne(); J.nouvelleDonne = false; }
                dernier = n;
            }).observe(el, { childList: true });
        });

        // scores qui "pulsent" quand ils changent
        ['score-eq1', 'score-eq2', 'manche-eq1', 'manche-eq2'].forEach(id => {
            const el = $(id); if (!el) return; let v = el.textContent;
            new MutationObserver(() => { if (el.textContent !== v) { v = el.textContent; el.classList.remove('score-pop'); void el.offsetWidth; el.classList.add('score-pop'); } })
                .observe(el, { childList: true, characterData: true, subtree: true });
        });

        // fin de manche : victoire / défaite
        observer('modal-fin-manche', { attributes: true, attributeFilter: ['style'] }, () => {
            const m = $('modal-fin-manche'); if (!m || m.style.display === 'none') return;
            const bon = m.querySelector('.fin-resultat.ok'), mauvais = m.querySelector('.fin-resultat.ko');
            setTimeout(() => {
                if (bon) { S.gagne(); J.confettis(); vib([40, 60, 40, 60, 90]); }
                else if (mauvais) { S.perd(); J.secousse(); vib(200); }
            }, 250);
        });

        // bouton son
        const b = document.createElement('button'); b.id = 'lgj-son'; b.setAttribute('aria-label', 'Son');
        const maj = () => { b.textContent = J.muet ? '🔇' : '🔊'; try { estMuet = J.muet; } catch (e) {} };
        b.onclick = () => { J.muet = !J.muet; localStorage.setItem('lgj_muet', J.muet ? '1' : '0'); maj(); if (!J.muet) S.pli(); };
        maj(); document.body.appendChild(b);

        // symboles flottants dans les menus
        ['menu-principal', 'ecran-accueil'].forEach(id => {
            const el = $(id); if (!el || reduit) return;
            const f = document.createElement('div'); f.className = 'lgj-suits';
            for (let i = 0; i < 16; i++) {
                const s = document.createElement('span'); s.textContent = '♠♥♦♣'[i % 4];
                s.style.cssText = `left:${Math.random() * 100}%;font-size:${24 + Math.random() * 40}px;animation-duration:${12 + Math.random() * 14}s;animation-delay:${-Math.random() * 20}s;color:${i % 4 === 1 || i % 4 === 2 ? '#e74c3c' : '#fff'}`;
                f.appendChild(s);
            }
            el.prepend(f);
        });
        addEventListener('pointerdown', () => audio(), { once: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
