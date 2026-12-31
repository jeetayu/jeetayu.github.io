/* primer-core.js - amplicon primer picking helpers (no dependencies).
   Tm: SantaLucia 1998 nearest-neighbour, 50 mM Na+, 250 nM primer. Approximate:
   confirm with the polymerase vendor's calculator (NEB / Thermo) before ordering. */
(function (root) {
  'use strict';
  var NN = {
    AA: [-7.9, -22.2], TT: [-7.9, -22.2], AT: [-7.2, -20.4], TA: [-7.2, -21.3],
    CA: [-8.5, -22.7], TG: [-8.5, -22.7], GT: [-8.4, -22.4], AC: [-8.4, -22.4],
    CT: [-7.8, -21.0], AG: [-7.8, -21.0], GA: [-8.2, -22.2], TC: [-8.2, -22.2],
    CG: [-10.6, -27.2], GC: [-9.8, -24.4], GG: [-8.0, -19.9], CC: [-8.0, -19.9]
  };
  var COMP = { A: 'T', T: 'A', G: 'C', C: 'G', N: 'N' };

  function revcomp(s) {
    var o = '';
    for (var i = s.length - 1; i >= 0; i--) o += COMP[s[i]] || 'N';
    return o;
  }
  function gcFrac(s) {
    var n = 0;
    for (var i = 0; i < s.length; i++) if (s[i] === 'G' || s[i] === 'C') n++;
    return n / s.length;
  }
  function tm(s, naM, primerM) {
    naM = naM || 0.05; primerM = primerM || 250e-9;
    var dH = 0, dS = 0, i;
    for (i = 0; i < s.length - 1; i++) {
      var v = NN[s.substr(i, 2)];
      if (!v) return NaN;
      dH += v[0]; dS += v[1];
    }
    [s[0], s[s.length - 1]].forEach(function (b) {
      if (b === 'G' || b === 'C') { dH += 0.1; dS += -2.8; } else { dH += 2.3; dS += 4.1; }
    });
    dS += 0.368 * (s.length - 1) * Math.log(naM);
    return (dH * 1000) / (dS + 1.987 * Math.log(primerM / 4)) - 273.15;
  }
  function hasRun(s, n) {
    var run = 1;
    for (var i = 1; i < s.length; i++) {
      run = s[i] === s[i - 1] ? run + 1 : 1;
      if (run >= n) return true;
    }
    return false;
  }
  function hasDiRepeat(s, n) {
    for (var i = 0; i + 2 * n <= s.length; i++) {
      var d = s.substr(i, 2), ok = d[0] !== d[1];
      for (var k = 1; k < n && ok; k++) if (s.substr(i + 2 * k, 2) !== d) ok = false;
      if (ok) return true;
    }
    return false;
  }
  /* 3' end can pair with the primer itself (self-dimer / hairpin cap) */
  function selfCap(s) { return s.indexOf(revcomp(s.slice(-4))) >= 0; }
  /* 3' end of a can pair with b (cross-dimer) */
  function crossCap(a, b) { return b.indexOf(revcomp(a.slice(-4))) >= 0; }

  function scorePrimer(p, o) {
    if (/[^ACGT]/.test(p)) return null;
    var g = gcFrac(p) * 100;
    if (g < o.gcMin || g > o.gcMax) return null;
    var t = tm(p);
    if (!(t >= o.tmMin && t <= o.tmMax)) return null;
    if (hasRun(p, 5) || hasDiRepeat(p, 4) || selfCap(p)) return null;
    var tail = p.slice(-5), gcTail = 0, i;
    for (i = 0; i < tail.length; i++) if (tail[i] === 'G' || tail[i] === 'C') gcTail++;
    if (gcTail > 3) return null;
    var pen = Math.abs(t - o.tmOpt) + Math.abs(p.length - 22) * 0.2 + Math.abs(g - 50) * 0.05;
    if (p[p.length - 1] !== 'G' && p[p.length - 1] !== 'C') pen += 0.5;
    return { tm: t, gc: g, pen: pen };
  }
  /* repeat-masked 3' end (soft-masked lowercase in the source) is a poor primer end */
  function maskedEnd(raw3) {
    var n = 0;
    for (var i = 0; i < raw3.length; i++) if (raw3[i] >= 'a' && raw3[i] <= 'z') n++;
    return n >= 4;
  }

  /* seq: template (case = soft mask allowed). o.tStart/o.tEnd: 0-based target interval
     [tStart, tEnd) (a cut site is tStart === tEnd). o.flank: min bases between the target
     and each primer's 3' end. Returns {pairs, nF, nR}. */
  function pick(seq, o) {
    var d = {
      lenMin: 18, lenMax: 26, tmMin: 57, tmMax: 63, tmOpt: 60, gcMin: 40, gcMax: 60,
      ampMin: 400, ampMax: 800, flank: 150, maxTmDiff: 2.5, nPairs: 8
    };
    for (var k in d) if (o[k] === undefined || o[k] === null || o[k] === '') o[k] = d[k];
    var raw = seq, S = seq.toUpperCase(), F = [], R = [], L, s;
    var fEndMax = o.tStart - o.flank;          /* exclusive end of fwd primer */
    var rStartMin = o.tEnd + o.flank;          /* start of rev primer */
    var fFrom = Math.max(0, o.tEnd - o.ampMax);
    var rTo = Math.min(S.length, o.tStart + o.ampMax);
    for (s = fFrom; s < fEndMax; s++) {
      for (L = o.lenMin; L <= o.lenMax; L++) {
        if (s + L > fEndMax) break;
        var pf = S.substr(s, L), sf = scorePrimer(pf, o);
        if (!sf || maskedEnd(raw.substr(s + L - 8, 8))) continue;
        F.push({ s: s, e: s + L, seq: pf, tm: sf.tm, gc: sf.gc, pen: sf.pen });
      }
    }
    for (s = rStartMin; s < rTo; s++) {
      for (L = o.lenMin; L <= o.lenMax; L++) {
        if (s + L > rTo) break;
        var pr = revcomp(S.substr(s, L)), sr = scorePrimer(pr, o);
        if (!sr || maskedEnd(raw.substr(s, 8))) continue;   /* 3' end of rev primer = left end on top strand */
        R.push({ s: s, e: s + L, seq: pr, tm: sr.tm, gc: sr.gc, pen: sr.pen });
      }
    }
    var cand = [], i, j;
    for (i = 0; i < F.length; i++) {
      for (j = 0; j < R.length; j++) {
        var f = F[i], r = R[j], size = r.e - f.s;
        if (size < o.ampMin || size > o.ampMax) continue;
        var dt = Math.abs(f.tm - r.tm);
        if (dt > o.maxTmDiff) continue;
        if (crossCap(f.seq, r.seq) || crossCap(r.seq, f.seq)) continue;
        var ctr = (o.tStart + o.tEnd) / 2, asym = Math.abs((ctr - f.e) - (r.s - ctr));
        cand.push({ f: f, r: r, size: size, score: f.pen + r.pen + dt + 0.003 * asym });
      }
    }
    cand.sort(function (a, b) { return a.score - b.score; });
    var out = [];
    for (i = 0; i < cand.length && out.length < o.nPairs; i++) {
      var c = cand[i], dup = false;
      for (j = 0; j < out.length; j++) {
        if (Math.abs(out[j].f.s - c.f.s) < 8 && Math.abs(out[j].r.e - c.r.e) < 8) { dup = true; break; }
      }
      if (!dup) out.push(c);
    }
    return { pairs: out, nF: F.length, nR: R.length };
  }

  /* find a guide (either strand) in seq; returns [{pos, strand, cut}] with cut = 0-based
     boundary between the 3rd and 4th base upstream of the PAM (SpCas9) */
  function findGuide(seq, guide) {
    var S = seq.toUpperCase(), g = guide.toUpperCase().replace(/[^ACGT]/g, ''), res = [], p;
    if (g.length < 17) return res;
    var rc = revcomp(g);
    p = S.indexOf(g);
    while (p >= 0) { res.push({ pos: p, strand: '+', cut: p + g.length - 3 }); p = S.indexOf(g, p + 1); }
    p = S.indexOf(rc);
    while (p >= 0) { res.push({ pos: p, strand: '-', cut: p + 3 }); p = S.indexOf(rc, p + 1); }
    return res;
  }

  root.PrimerCore = { tm: tm, revcomp: revcomp, gcFrac: gcFrac, pick: pick, findGuide: findGuide };
})(typeof globalThis !== 'undefined' ? globalThis : this);
