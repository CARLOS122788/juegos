// Dibujos animados de los personajes (hojas de datos.js) y los ocho enemigos nuevos, uno por mundo.
// Mientras una hoja no ha cargado, el juego usa el dibujo anterior.
'use strict';
const DIB = (() => {
  const cache = new Map(), ALTO = { chico: 36, grande: 57 }, PI = Math.PI;
  const base = document.currentScript.src.replace(/[^/]*$/, ''), ver = (document.currentScript.src.match(/\?.*$/) || [''])[0];
  function hoja(archivo) {
    let i = cache.get(archivo);
    if (!i) { i = new Image(); i.decoding = 'async'; i.onload = () => { i.lista = true; }; i.src = base + archivo + '.webp' + ver; cache.set(archivo, i); }
    return i.lista ? i : null;
  }
  // Pinta un cuadro con los pies en (x, y). s = tamaño logico de cada pixel de la hoja
  function cuadro(g, img, d, n, x, y, s, dir = 1, o) {
    const w = d.w * s, h = d.h * s;
    g.save(); g.translate(x, y);
    if (o) { if (o.alfa !== undefined) g.globalAlpha *= o.alfa; if (o.giro) { g.translate(0, -h * .42); g.rotate(o.giro); g.translate(0, h * .42); } if (o.sx) g.scale(o.sx, o.sy); }
    if (dir < 0) g.scale(-1, 1);
    g.drawImage(img, n % d.c * d.w, fdiv(n, d.c) * d.h, d.w, d.h, -w / 2, -h, w, h);
    g.restore();
  }
  // -- heroes -------------------------------------------------------------
  const traje = (style, power) => power === 2 ? 'fuego' : power === 3 ? 'pluma' : style.id;
  const hojaHeroe = (id, style, power) => hoja(id + '-' + traje(style, power));
  function alas(g, x, y, s, dir, t, vuela) {
    for (const lado of [1, 0]) {
      g.save(); g.translate(x - dir * (lado ? 3 : 7) * s, y); g.scale(dir * s, s); g.rotate((vuela ? Math.sin(t * .55) * .55 : Math.sin(t * .07) * .1) + (lado ? .25 : 0));
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-6, -14, -18, -19, -27, -18); g.quadraticCurveTo(-24, -12, -25, -10); g.quadraticCurveTo(-21, -6, -21, -3); g.quadraticCurveTo(-16, -1, -15, 2); g.quadraticCurveTo(-8, 5, 0, 3); g.closePath();
      g.fillStyle = lado ? '#cfe9fb' : '#ffffff'; g.fill(); g.lineWidth = 2; g.lineJoin = 'round'; g.strokeStyle = '#172339'; g.stroke();
      g.beginPath(); g.moveTo(-21, -10); g.quadraticCurveTo(-13, -8, -6, -2); g.moveTo(-17, -4); g.quadraticCurveTo(-11, -3, -6, 0); g.lineWidth = 1.3; g.strokeStyle = '#8fc4e8'; g.stroke();
      g.restore();
    }
  }
  function poseHeroe(game, p) {
    const f = game.frame, moviendo = Math.abs(p.vx) > .3;
    if (game.state === 'flag' && (game.flag_phase >= 2 || (!moviendo && p.on_ground && game.flag_phase !== 0))) return 15;
    if (game.state === 'warp') return 8;
    if (!p.on_ground) {
      if (game.inWater(p)) return 19 + fdiv(f, 11) % 2;
      return p.vy < -2.5 ? 11 : p.vy < 2 ? 12 : 13;
    }
    if (moviendo) return Math.floor(p.anim * 2) % 8;
    const t = f % 230; if (t > 220) return 10;
    return fdiv(f, 34) % 2 ? 9 : 8;
  }
  // agachado: encogido si esta quieto, en cuclillas si gatea; nunca pasa de un bloque de alto
  function agachado(g, img, d, p, x, y, dir, f) {
    const gatea = Math.abs(p.vx) > .3 && Math.abs(p.vx) < 1.6 && p.on_ground, n = gatea ? 18 : 21, t = Math.min(5, p._agT = (p._agT || 0) + 1);
    const s = ALTO.grande * .76 / d.u, paso = gatea ? Math.sin(p.anim * 9) : Math.sin(f * .07) * .4;
    const sy = Math.min(1, 32 / (d.b[n][1] * ALTO.grande * .76)) * (1 + (5 - t) * .07), o = { sx: 1.05 + paso * .015, sy: sy * (1 - Math.max(0, paso) * .035), giro: gatea ? paso * .035 : -dir * ({ chispa: .06, rayo: .36, luna: .34, bruma: .1, tejo: .32 }[p.ch.id] || 0) };
    if (p.power === 4) alas(g, x, y - 15, .66, dir, f, false);
    cuadro(g, img, d, n, x, y + (gatea ? 2 : 0), s, dir, o);
  }
  function jinete(g, game, p, x, y, style, silla, o) {
    const d = HOJAS_DIB, img = hoja('caballo-' + silla.id), hi = hojaHeroe(p.ch.id, style, p.power), v = Math.abs(p.vx), f = game.frame;
    if (!img || !hi) return false;
    let n = 8, paso = 0;
    if (p.bite > 6 || (p.horseCharge > 0 && p.on_ground)) n = p.bite > 6 ? 14 : fdiv(f, 2) % 8;
    else if (p.horseSlam) n = 13;
    else if (!p.on_ground) n = p.vy < 1.5 ? 12 : 13;
    else if (v > .3) { paso = (p.pasoC = (p.pasoC || 0) + (v > 2.2 ? v * .058 : v * .1)); n = v > 2.2 ? Math.floor(paso) % 8 : 16 + Math.floor(paso) % 8; }
    else n = f % 210 > 198 ? 10 : 8 + (fdiv(f, 40) % 2);
    const H = 63, sc = H / d.caballo.u, S = d.caballo.silla[n], dir = p.facing < 0 ? -1 : 1, hd = d[p.ch.id];
    const alto = p.power ? 52 : 40, hs = alto / hd.u, rapido = n < 8 || n > 11 && n < 15;
    const m = n < 8 ? (v > 6 ? 18 : 17) : n === 12 || n === 14 ? 18 : n === 13 ? 17 : 16;
    const baja = m === 18 ? .33 : m === 17 ? .4 : .42, bote = rapido && p.on_ground ? Math.sin((n % 8) / 8 * TAU) * 1.2 : 0;
    cuadro(g, img, d.caballo, n, x, y + (n < 8 ? 1 : 0), sc, dir, o);
    const jx = x + dir * (S[0] * H - 1), jy = y - S[1] * H + baja * alto + bote;
    if (p.power === 4) alas(g, jx, jy - alto * .62, alto / 57, dir, f, !p.on_ground);
    cuadro(g, hi, hd, m, jx + dir * 2, jy, hs, dir, o);
    return true;
  }
  // -- movimiento de los enemigos: el cuadro que toca ----------------------
  const ciclo = (e, v, n) => fdiv(e.t, v) % n;
  function poseJefe(e) {
    const c = e._d || (e._d = { x: e.x, at: 0, pr: 0, hz: 0 });
    const dx = Math.abs(e.x - c.x); c.x = e.x;
    if (c.avisaba && !e.warning) c.at = 26;
    c.avisaba = !!e.warning; if (c.at > 0) c.at--;
    if (e.state !== 'alive') return 13;
    if (e.stunned > 0) return 13;
    if (e.inv > 0) return 11;
    if (e.warning) return 8;
    if (e.charge || e.sub > 0 || c.at > 0) return 9;
    const t = e.timer || 0;
    if (e.btype === 'payaso') { const P = Math.round(85 / (e.hp <= e.maxhp / 2 ? 1.4 : 1)), q = t % P; if (q > P - 16) return 8; if (q < 14) return 9; }
    if (e.btype === 'mono') { const P = Math.round(95 / (e.hp <= e.maxhp / 2 ? 1.4 : 1)), q = t % P; if (q > 36 && q < 50) return 8; if (q >= 50 && q < 62 && e.on_ground) return 9; }
    if (e.btype === 'yeti') { const P = Math.round(110 / (e.hp <= e.maxhp / 2 ? 1.4 : 1)), q = t % P; if (q > 24 && q < 40) return 8; if (q >= 40 && q < 58) return 9; }
    if (e.btype === 'brujo') { const q = t % 300, P = Math.round(70 / (e.hp <= e.maxhp / 2 ? 1.4 : 1)); if (q < 190) { const k = q % P; return k > 4 && k < 20 ? 8 : k >= 20 && k < 36 ? 9 : 12; } if (q > 200 && dx < .3) return 10; }
    if (e.btype === 'ceniza') { const q = t % 55; if (q > 40) return 8; if (q < 14) return 9; }
    if (e.btype === 'fantasma') return dx > .5 ? 4 + ciclo(e, 8, 4) : ciclo(e, 11, 4);
    if (!e.on_ground) return 12;
    return dx > .25 ? 4 + ciclo(e, 8, 4) : ciclo(e, 13, 4);
  }
  function enemigo(game, e, ex, ey) {
    const g = game.g, D = HOJAS_DIB, x = ex + e.w / 2, y = ey + e.h, caido = e.state === 'flip', k = e.kind;
    let id, n = 0, dir = e.vx > 0 ? 1 : -1, dy = 0, o = null, s = 1;
    if (k === 'native' || e.mini) {
      const w = e.species; id = (e.mini ? 'guardian-' : 'nativo-') + w; dir = e.facing;
      const per = e.mini ? 100 - w * 3 : 165 - w * 5, t = e.t % per, dispara = e.mini || (w >= 2 && w !== 3);
      if (caido || (e.mini && e.state !== 'alive')) n = 7;
      else if (e.mini && e.inv > 0) n = 7;
      else if (e.flash) n = t > per - 12 ? 5 : 4;
      else if (t < 16 && dispara || (w === 3 && !e.on_ground && !e.mini)) n = 6;
      else if (!e.mini && w === 1 && t < 35 || (w === 7 && !e.mini && t < 24)) n = w === 7 ? 6 : ciclo(e, 4, 4);
      else n = !e.mini && w === 5 ? 4 : ciclo(e, (w === 4 || w === 6) ? 6 : 8, 4);
      if (e.flash && fdiv(e.t, 4) % 2) o = { sx: 1.06, sy: .95 };
      if ((w === 4 || w === 6) && !e.mini) dy = 4;
    } else if (k === 'boss') {
      id = 'jefe-' + e.btype; dir = e.facing > 0 ? 1 : -1; n = poseJefe(e);
      if (e.warning && e.warning.dir) dir = e.warning.dir;
      if (e.ghost) o = { alfa: .22 };
      if (e.btype === 'fantasma' || e.btype === 'brujo' && !e.on_ground) dy = 4;
    } else if (NUEVOS[k]) {
      id = 'nuevo-' + NUEVOS[k].id; n = caido ? 7 : e.pose || 0; dir = e.facing;
      if (e.alfa !== undefined && e.alfa < 1) o = { alfa: e.alfa };
      if (e.rueda) { o = { giro: e.rueda * dir }; }
    } else {
      switch (k) {
        case 'g': id = 'bellota'; n = e.state === 'squash' ? (e.timer > 22 ? 6 : 7) : caido ? 6 : ciclo(e, 7, 4); break;
        case 's': id = 'puas'; n = caido ? 6 : ciclo(e, 7, 4); break;
        case 'b': id = 'murcielago'; n = ciclo(e, 4, 8); dy = 8; break;
        case 'k': id = 'tortuga'; n = e.state === 'alive' ? ciclo(e, 8, 4) : e.state === 'shellmove' ? 6 : e.timer < 60 && fdiv(e.timer, 5) % 2 ? 7 : 6; if (caido) n = 6; break;
        case 'w': id = 'tortuga'; n = 4 + ciclo(e, 6, 2); break;
        case 'f': id = 'pez'; n = ciclo(e, 7, 4); dy = 5; break;
        case 'j': id = 'pez'; n = 4 + ciclo(e, 6, 4); dir = 1; o = { giro: e.trialIndex !== undefined ? 0 : e.vy < 0 ? -1.2 : 1.2 }; dy = 5; break;
        case 'l': id = 'lava'; n = ciclo(e, 6, 4); dir = 1; o = { giro: 0, sx: 1, sy: e.vy > 1 ? -1 : 1 }; if (o.sy < 0) dy = -30; dy += 5; break;
        case 't': { id = 'lava'; const every = Math.max(70, 150 - game.level.world * 9), q = e.timer % every; n = q > every - 14 || q < 8 && e.timer > 8 ? 7 : q > every - 30 ? 6 : q > every - 46 ? 5 : 4; dir = game.player.x > e.x ? 1 : -1; s = 1.22; break; }
        case 'z': id = 'zombi'; n = e.state === 'down' ? (e.timer <= 36 ? 7 : 6) : caido ? 6 : ciclo(e, 9, 6); break;
        case 'x': { id = 'lobo'; const p = game.cercano ? game.cercano(e.x) : game.player, listo = e.on_ground && e.cool <= 18 && Math.abs(p.x - e.x) < WEREWOLF_POUNCE_RANGE + 28 && Math.abs(p.y - e.y) < 70; n = e.pounce || caido ? 7 : listo ? 6 : ciclo(e, 6, 6); break; }
        case 'h': id = 'bruja'; n = e.t < e.castUntil ? 7 : (e.t % 140 > 122 ? 6 : ciclo(e, 8, 6)); break;
        default: return false;
      }
    }
    const img = hoja(id); if (!img) return !!NUEVOS[k];
    const d = D[id];
    if (e.inv > 0 && (k === 'boss' || e.mini) && e.state === 'alive' && fdiv(game.frame, 3) % 2 === 0) o = { ...(o || {}), alfa: .45 };
    if (caido) { o = { giro: (e.vx > 0 ? 1 : -1) * Math.min(.5, (e._cae = (e._cae || 0) + 1) * .02) }; dir = e.vx > 0 ? -1 : 1; if (!TIENE_DERROTA.has(id)) o.giro = PI; }
    if (e.trialIndex !== undefined && e.state === 'alive') { EL(g, [68, 191, 204, 88], ex - 7, ey - 7, e.w + 14, e.h + 14); CI(g, '#bef9ed', x, ey - 9, 3); }
    cuadro(g, img, d, n, x, y + dy + 1, d.a / d.u * s, dir, o);
    if (e.stunned > 0 && e.state === 'alive') for (let i = 0; i < 3; i++) { const a = game.frame * .12 + i * TAU / 3; CI(g, '#ffdf68', x + Math.cos(a) * 24, ey - 14 + Math.sin(a) * 6, 3); }
    return true;
  }
  const TIENE_DERROTA = new Set(['bellota', 'puas', 'tortuga', 'zombi', 'lobo', 'bruja']);
  for (let i = 0; i < 8; i++) TIENE_DERROTA.add('nativo-' + i).add('guardian-' + i);
  for (const k of ['topo', 'cactus', 'pulpo', 'rana', 'pinguino', 'jarron', 'farol', 'roca']) TIENE_DERROTA.add('nuevo-' + k);
  const vistas = new Map();
  return {
    hoja, enemigo, olvida() { vistas.clear(); },
    // carga por adelantado lo que usara el nivel
    prepara(game) {
      const L = game.level, w = L.world, ids = new Set(['nativo-' + w, 'guardian-' + w, 'jefe-' + BOSSES[w], 'nuevo-' + NUEVOS['n' + w].id]);
      const de = { g: 'bellota', s: 'puas', b: 'murcielago', k: 'tortuga', w: 'tortuga', f: 'pez', j: 'pez', l: 'lava', t: 'lava', z: 'zombi', x: 'lobo', h: 'bruja' };
      for (const a of L.areas) for (const e of a.enemies) if (de[e.kind]) ids.add(de[e.kind]);
      ids.forEach(hoja); hoja('caballo-' + game.saddleStyle().id);
      for (const c of new Set([game.charIdx, game.dos ? game.charIdx2 : game.charIdx])) { const id = CHARACTERS[c].id, st = game.unlockedStyle(HERO_STYLES, game.prog.wardrobe?.colors[id]); for (const q of [1, 2, 3]) hojaHeroe(id, st, q); }
    },
    // retrato para menus, mapa y vestidor (mismo tamaño que el dibujo anterior)
    retrato(id, style, n = 8, chico = false) {
      const caballo = id === 'horse', clave = id + style.id + n + chico;
      if (vistas.has(clave)) return vistas.get(clave);
      const img = hoja(caballo ? 'caballo-' + style.id : id + '-' + style.id); if (!img) return null;
      const d = HOJAS_DIB[caballo ? 'caballo' : id], det = AS; let c;
      if (caballo) { c = mk(60, 47, Math.min(6, det * 3)); const s = 46 / d.h; cuadro(c.getContext('2d'), img, d, 8, 30, 47, 1 / d.u * 45, 1); }
      else { const W0 = chico ? 30 : 42, H0 = chico ? 30 : 52; c = mk(W0, H0, Math.min(4, det * 3)); cuadro(c.getContext('2d'), img, d, n, W0 / 2, H0 - .5, Math.min((H0 - 1) / (d.b[n][1] * d.u), (W0 - 1) / (d.b[n][0] * d.u)), 1); }
      vistas.set(clave, c); return c;
    },
    caballoSolo(game, hs, cam) {
      const img = hoja('caballo-' + game.saddleStyle().id); if (!img) return false;
      const q = (hs.t + Math.floor(hs.x)) % 420, v = Math.abs(hs.vx);
      const n = hs.vy ? 12 : hs.fleeFrames > 20 && v > 1 ? fdiv(hs.t, 3) % 8 : v > .2 ? fdiv(hs.t, 4) % 8 : q > 250 && q < 360 ? 11 : q > 400 ? 10 : 8 + fdiv(q, 40) % 2;
      cuadro(game.g, img, HOJAS_DIB.caballo, n, Math.floor(hs.x + HBW / 2) - cam, Math.floor(hs.y + HH) + 1, 63 / HOJAS_DIB.caballo.u, hs.facing < 0 ? -1 : 1);
      return true;
    },
    jugador(game, cam) {
      const p = game.player, g = game.g, muere = game.state === 'dying', x = Math.floor(p.x + p.w / 2) - cam, y = Math.floor(p.y + p.h) + 1, f = game.frame;
      const style = game.unlockedStyle(HERO_STYLES, game.prog.wardrobe?.colors[p.ch.id]);
      if (p.star > 0 && !muere) { g.save(); g.filter = `hue-rotate(${(f * 25) % 360}deg) saturate(1.8) brightness(1.2)`; }
      let ok;
      if (p.horse && !muere) ok = jinete(g, game, p, x, y, style, game.saddleStyle());
      else {
        const img = hojaHeroe(p.ch.id, style, p.power), d = HOJAS_DIB[p.ch.id], dir = p.facing >= 0 ? 1 : -1, alto = p.agach ? ALTO.chico : p.power ? ALTO.grande : ALTO.chico, s = alto / d.u;
        ok = !!img;
        if (ok) {
          if (muere) cuadro(g, img, d, 14, x, y, s, dir, { giro: -dir * Math.min(1.1, (170 - game.state_timer) * .03) });
          else if (p.spinFrames > 0 && (game.state === 'play' || game.state === 'pause')) {
            const cy = y - alto * .42, a = (SPIN_DURATION - p.spinFrames) * .42;
            const aro = (c, w, r, i, z) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, cy, r, 9, -.24, i, z); g.stroke(); };
            aro('rgba(136,236,255,.57)', 3, alto * .55, PI, TAU);
            cuadro(g, img, d, 21, x, y, s, dir, { giro: a * dir });
            aro('rgba(219,252,255,.9)', 2, alto * .6, 0, PI); CI(g, '#dcfeff', x + Math.cos(a) * alto * .58, cy + Math.sin(a) * 9, 2.4);
          } else if (p.agach && game.state !== 'flag') {
            agachado(g, img, d, p, x, y, dir, f);
          } else {
            const n = poseHeroe(game, p), agua = n === 19 || n === 20;
            // aplastarse un poco al caer y estirarse al saltar
            if (p._agT) { p._agT = 0; p._aplasta = 6; }
            if (p.on_ground && p._aire > 6) p._aplasta = 7; p._aire = p.on_ground ? 0 : (p._aire || 0) + 1;
            const q = p._aplasta > 0 ? p._aplasta-- / 7 : 0, o = q ? { sx: 1 + q * .1, sy: 1 - q * .12 } : null;
            if (p.power === 4) alas(g, x, y - alto * .4, alto / 57, dir, f, !p.on_ground);
            cuadro(g, img, d, n, x, y + (agua ? -2 : 0), s * (agua ? .92 : 1), dir, o);
          }
        }
      }
      if (p.star > 0 && !muere) g.restore();
      return ok;
    },
    proyectil(g, hz, x, y, f) {
      if (hz.dib === 'terron') { CI(g, '#2c1a14', x, y, 9.5); CI(g, '#8a5630', x, y, 8); CI(g, '#b57a45', x - 2.5, y - 2.5, 4); CI(g, '#5f381f', x + 3, y + 3, 2); }
      else if (hz.dib === 'tinta') { EL(g, '#1b1430', x - 9, y - 8, 18, 16); EL(g, '#50307e', x - 7, y - 6.5, 14, 13); CI(g, '#b79bf0', x - 3, y - 3, 2.4); }
      else if (hz.dib === 'espina') { g.save(); g.translate(x, y); g.rotate(Math.atan2(hz.vy, hz.vx)); PO(g, '#172339', [[12, 0], [-9, -5.5], [-6, 0], [-9, 5.5]]); PO(g, '#fff3cf', [[9, 0], [-6, -3.2], [-4, 0], [-6, 3.2]]); g.restore(); }
      else return false;
      return true;
    },
  };
})();

// ---------------------------------------------------------------------------
// Enemigos nuevos: n0 a n7, uno por mundo
// ---------------------------------------------------------------------------
const NUEVOS = {
  n0: { id: 'topo', nombre: 'Terrón', tam: [34, 38] }, n1: { id: 'cactus', nombre: 'Pinchos', tam: [36, 42] },
  n2: { id: 'pulpo', nombre: 'Tintín', tam: [36, 38] }, n3: { id: 'rana', nombre: 'Tambor', tam: [38, 30] },
  n4: { id: 'pinguino', nombre: 'Patín', tam: [32, 38] }, n5: { id: 'jarron', nombre: 'Ánfora', tam: [34, 40] },
  n6: { id: 'farol', nombre: 'Farolín', tam: [32, 38] }, n7: { id: 'roca', nombre: 'Magmín', tam: [36, 40] },
};
for (const k in NUEVOS) { ENEMY_SIZES[k] = NUEVOS[k].tam; if (k !== 'n6') HORSE_GROUND_TARGETS.add(k); SPIN_WEAK_ENEMIES.add(k); }
// Cambia algunos enemigos comunes por los nuevos. Asi no se mueve nada mas del nivel.
function poneNuevos(level) {
  const k = "n" + level.world;
  level.areas.forEach((a, ia) => {
    if (a.kind === 'nubes' || a.water.length && ia > 0 || a.theme === 'agua') return;
    const lista = a.ents.filter(e => 'gkzs'.includes(e[0]) && e[2] === 12).sort((p, q) => p[1] - q[1]);
    let ultimo = -99;
    lista.forEach((e, i) => {
      if (i % 3 !== 1 || e[1] - ultimo < 9 || e[1] < 14) return;
      const x = e[1]; let piso = true;
      for (let d = -2; d <= 2; d++) if (a.grid[13]?.[x + d] !== '#' || (a.grid[12][x + d] || ' ') !== ' ') piso = false;
      if (!piso) return;
      ultimo = x; e[0] = k;
    });
  });
}
// pose: cuadro de la hoja; fase: que esta haciendo; f: cuadros en esa fase
function mueveNuevo(game, e, p) {
  const a = game.area, dx = p.x + p.w / 2 - (e.x + e.w / 2), lejos = Math.abs(dx), dir = dx < 0 ? -1 : 1, juega = game.state === 'play', alto = Math.abs(p.y + p.h - e.y - e.h);
  if (!e.fase) { e.fase = 'inicio'; e.f = 0; e.facing = -1; e.ox = e.x; e.vx = 0; e.oy = e.y - 12; }
  e.f++;
  const va = (fase) => { e.fase = fase; e.f = 0; };
  const tira = (dib, kind, vx, vy, extra) => { a.hazards.push({ x: e.x + e.w / 2 + e.facing * e.w * .45, y: e.y + 8, vx, vy, kind, dib, life: 240, r: 8, ...extra }); if (Math.abs(e.x - game.cam_x - W / 2) < W) game.snd.play('fire'); };
  const orilla = () => e.on_ground && !game.solid(fdiv(e.x + (e.vx > 0 ? e.w + 3 : -3), TS), fdiv(e.y + e.h + 4, TS));
  const pasea = v => { if (!e.vx) e.vx = e.facing * v; e.vx = Math.sign(e.vx) * v; if (orilla()) e.vx = -e.vx; if (game.moveX(e, e.vx)) e.vx = -e.vx; e.facing = Math.sign(e.vx) || e.facing; };
  const cae = (gr = .55, max = MAX_FALL) => { e.vy = Math.min(e.vy + gr, max); const [r] = game.moveY(e, e.vy); e.on_ground = r === 'floor'; if (e.on_ground || r === 'ceil') e.vy = Math.max(0, e.on_ground ? 0 : e.vy); if (game.overlapTiles(e.rect(), 'v').length) e.state = 'dead'; };
  const vuelo = v => { e.vx = v; if (game.moveX(e, v)) e.vx = 0; };
  const nivel = 1 + game.level.world * .04; e.oculto = false; e.duro = false;
  switch (e.kind) {
    case 'n0':                                            // topo: sale, avienta tierra y se mete
      if (e.fase === 'inicio') { e.pose = 0; e.oculto = true; e.facing = dir; if (e.f > 45 && lejos < 270 && alto < 150 && juega) va('asoma'); }
      else if (e.fase === 'asoma') { e.pose = 1; e.oculto = true; e.facing = dir; if (e.f > 34) { va('sale'); e.vy = -6; game.snd.play('break'); } }
      else if (e.fase === 'sale') { e.pose = 2; if (e.f > 6 && e.on_ground) va('rie'); }
      else if (e.fase === 'rie') { e.pose = 3; e.facing = dir; if (e.f > 30) va('carga'); }
      else if (e.fase === 'carga') { e.pose = 4; e.facing = dir; if (e.f > 34) { va('tira'); tira('terron', 'coco', dir * clamp(lejos / 62, 1.4, 4), -6.4, { y: e.y - 10 }); } }
      else if (e.fase === 'tira') { e.pose = 5; if (e.f > 34) va((e.tiros = (e.tiros || 0) + 1) % 2 ? 'carga' : 'mete'); }
      else { e.pose = 6; if (e.f > 34) va('inicio'); }
      cae(); break;
    case 'n1':                                            // cactus: camina, se infla y dispara espinas
      if (e.fase === 'inicio') { pasea(.7); e.pose = ciclo8(e); if (e.f > 90 && lejos < 260 && alto < 120 && juega) va('infla'); }
      else if (e.fase === 'infla') { e.pose = 4; e.facing = dir; if (e.f > 28) va('eriza'); }
      else if (e.fase === 'eriza') { e.pose = 5; e.duro = true; if (e.f > 26) { va('dispara'); for (const [vx, vy] of [[3.6, -.6], [3.1, -2.6], [2.3, -4.4]]) tira('espina', 'espina', e.facing * vx * nivel, vy, { r: 6 }); } }
      else { e.pose = 6; if (e.f > 40) va('inicio'); }
      cae(); break;
    case 'n2':                                            // pulpo: brinca, baja despacio y escupe tinta
      if (e.fase === 'inicio') { e.pose = 0; e.facing = dir; if (e.f > 26) va('agacha'); }
      else if (e.fase === 'agacha') { e.pose = 1; if (e.f > 14) { va('aire'); e.vy = -9.5; e.vx = (lejos < 300 ? dir : -Math.sign(e.x - e.ox) || dir) * 1.4; } }
      else if (e.fase === 'aire') { e.pose = e.vy < 0 ? 2 : 3; vuelo(e.vx); if (e.on_ground && e.f > 6) { e.vx = 0; va((e.saltos = (e.saltos || 0) + 1) % 2 === 0 && lejos < 330 && juega ? 'toma' : 'inicio'); } }
      else if (e.fase === 'toma') { e.pose = 4; e.facing = dir; if (e.f > 34) { va('escupe'); tira('tinta', 'fire', e.facing * 3 * nivel, -2.6, { r: 8 }); } }
      else if (e.fase === 'escupe') { e.pose = 5; if (e.f > 24) va('cansa'); }
      else { e.pose = 6; if (e.f > 55) va('inicio'); }
      cae(e.vy > 0 ? .12 : .45, e.vy > 0 ? 1.9 : 9); break;
    case 'n3':                                            // rana: salto largo y lengua
      if (e.fase === 'inicio') { e.pose = e.f % 44 > 26 ? 1 : 0; e.facing = dir; if (juega && e.f > 24 && lejos < 96 && alto < 34) va('lengua'); else if (e.f > 62 && lejos < 420) va('agacha'); }
      else if (e.fase === 'agacha') { e.pose = 2; if (e.f > 18) { va('aire'); e.vy = -8.4; e.vx = e.facing * clamp(lejos / 40, 2.2, 4.3); } }
      else if (e.fase === 'aire') { e.pose = e.f < 14 ? 3 : 4; vuelo(e.vx); if (e.on_ground && e.f > 6) { e.vx = 0; va('cae'); } }
      else if (e.fase === 'cae') { e.pose = 5; if (e.f > 16) va('inicio'); }
      else { e.pose = e.f < 12 ? 2 : 6; if (e.f > 34) va('inicio'); }
      cae(.42); break;
    case 'n4':                                            // pinguino: se desliza de panza
      if (e.fase === 'inicio') { pasea(.9); e.pose = ciclo8(e); if (e.f > 70 && lejos < 280 && alto < 60 && juega) { va('impulso'); e.facing = dir; } }
      else if (e.fase === 'impulso') { e.pose = 4; e.vx = 0; if (e.f > 28) { va('clavado'); e.vy = -3.4; e.vx = e.facing * 4.6; } }
      else if (e.fase === 'clavado') { e.pose = 5; vuelo(e.vx); if (e.on_ground && e.f > 4) va('desliza'); }
      else if (e.fase === 'desliza') {
        e.pose = 6; const v = Math.max(1.2, 5.2 * nivel - e.f * .045); e.vx = e.facing * v; if (orilla() || game.moveX(e, e.vx)) { e.facing *= -1; e.vx = e.facing * v; game.snd.play('bump'); }
        if (e.f % 4 === 0) game.particles.push({ k: 'hoofDust', x: e.x + e.w / 2 - e.facing * 16, y: e.y + e.h - 3, vx: -e.facing, vy: -.8, life: 14 });
        if (v <= 1.3 || e.f > 96) va('marea');
      } else { e.pose = 7; e.vx = 0; if (e.f > 50) va('inicio'); }
      cae(); break;
    case 'n5':                                            // jarron: parece adorno hasta que te acercas
      if (e.fase === 'inicio') { e.pose = 0; e.oculto = true; if (lejos < 135 && alto < 130 && e.f > 20 && juega) { va('asoma'); game.snd.play('select'); } }
      else if (e.fase === 'asoma') { e.pose = e.f < 22 ? 1 : 2; e.oculto = e.f < 22; e.facing = dir; if (e.f > 42) va('agacha'); }
      else if (e.fase === 'agacha') { e.pose = 3; e.facing = dir; if (e.f > 12) { va('aire'); e.vy = -7; e.vx = e.facing * clamp(lejos / 34, 1.2, 3.1); } }
      else if (e.fase === 'aire') { e.pose = e.vy < 0 ? 4 : lejos < 80 ? 6 : 5; vuelo(e.vx); if (e.on_ground && e.f > 5) { e.vx = 0; game.snd.play('bump'); va('piso'); } }
      else { e.pose = 2; if (e.f > 18) va(lejos > 420 ? 'inicio' : 'agacha'); }
      cae(.45); break;
    case 'n6':                                            // fantasma: se esconde y reaparece junto a ti
      e.on_ground = false; e.alfa = 1;
      if (e.fase === 'inicio') { e.pose = ciclo8(e); e.facing = dir; e.x += dir * .55; e.y = e.oy + Math.sin(e.t * .05) * 10; if (e.f > 130 && lejos < 330 && juega) va('tapa'); }
      else if (e.fase === 'tapa') { e.pose = e.f < 16 ? 4 : 5; e.alfa = clamp(1 - (e.f - 14) / 22, 0, 1); e.oculto = e.f > 20; if (e.f > 40) { va('nada'); } }
      else if (e.fase === 'nada') { e.alfa = 0; e.oculto = true; if (e.f === 46) { const x = clamp(p.x + (p.facing || 1) * 132, 40, a.w * TS - 80), lado = game.solid(fdiv(x + 16, TS), fdiv(e.oy + 20, TS)) ? e.x : x; e.x = lado; } if (e.f > 48) { e.facing = p.x < e.x ? -1 : 1; va('vuelve'); } }
      else if (e.fase === 'vuelve') { e.pose = 5; e.alfa = clamp(e.f / 34, .1, 1); e.oculto = true; if (e.f > 38) { va('asusta'); game.snd.play('star'); } }
      else { e.pose = 6; e.x += e.facing * 1.9; e.y = e.oy + Math.sin(e.f * .12) * 5; if (e.f > 52) va('inicio'); }
      break;
    default:                                              // roca: golpea el piso, se hace bola y rueda
      if (e.fase === 'inicio') { pasea(.65); e.pose = ciclo8(e); e.rueda = 0; if (e.f > 80 && lejos < 300 && alto < 90 && juega) { va('golpe'); e.facing = dir; } }
      else if (e.fase === 'golpe') { e.pose = 4; e.vx = 0; if (e.f === 2) game.snd.play('break'); if (e.f > 30) va('bola'); }
      else if (e.fase === 'bola') { e.pose = 5; e.duro = true; if (e.f > 16) va('rueda'); }
      else if (e.fase === 'rueda') { e.pose = 6; e.duro = true; e.vx = e.facing * 4.2; e.rueda = (e.rueda || 0) + .23; if (orilla() || game.moveX(e, e.vx)) { e.facing *= -1; e.vx = e.facing * 4.2; } if (e.f > 105) { va('para'); e.rueda = 0; } }
      else { e.pose = 5; e.vx = 0; if (e.f > 40) va('inicio'); }
      cae();
  }
}
const ciclo8 = e => fdiv(e.t, 8) % 4;
// Choque con el jugador en turno. Regresa true si ya se resolvio.
function tocaNuevo(game, e, pr, er) {
  const p = game.player;
  if (e.kind === 'n3' && e.fase === 'lengua' && e.f > 12 && e.f < 32 && e.state === 'alive') {
    const L = { x: e.facing > 0 ? er.x + er.w : er.x - 24, y: er.y + 4, w: 24, h: 12 };
    if (hit(pr, L) && !hit(pr, er)) { if (!(p.star > 0)) game.hurt(); return; }
  }
  if (!hit(pr, er) || e.oculto) return;
  if (p.star > 0) { game.killEnemy(e, 200); return; }
  const arriba = p.vy > 0 && p.y + p.h - e.y < 24;
  if (arriba && e.duro) { if (e.kind === 'n1' && !p.horse) game.hurt(); else { p.vy = game.inp.jump ? -11 : -7; game.snd.play('bump'); } return; }
  if (arriba) {
    game.stompBounce(e, 0); e.state = 'flip'; e.vy = -2; e.vx = 0;
    if (e.kind === 'n5') { game.snd.play('break'); for (let i = 0; i < 3; i++) { game.addCoin(); game.particles.push({ k: 'coin', x: e.x + i * 12 - 4, y: e.y - 6, vx: 0, vy: -5 - i, life: 26 }); } }
  } else game.hurt();
}
{
  const antes = Art.prototype.lookPreview;
  Art.prototype.lookPreview = function (id, style) { return DIB.retrato(id, style) || antes.call(this, id, style); };
  for (const c of CHARACTERS) DIB.hoja(c.id + '-original'); DIB.hoja('caballo-sendero');
}
