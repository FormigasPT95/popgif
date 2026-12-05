/* PopGIF Maker — module complémentaire de PopGIF : outils de modification
   (texte / images / vidéos par-dessus, têtes de potes, suivi de mouvement, rotation, découpe, son).
   Chargé par PopGIF seulement s'il est installé (Réglages → PopGIF Maker). */
(() => {
  if (window.__makerLoaded) return; window.__makerLoaded = true;
window.loadAudioDur = function loadAudioDur(src) {
  const a = new Audio(ed._audioLocal || src); a.preload = 'metadata';
  a.onloadedmetadata = () => {
    if (!ed) return; ed.aDur = a.duration || 0;
    if (ed.aDur > 0.4) {
      $('#eATa').max = ed.aDur.toFixed(1); $('#eATb').max = ed.aDur.toFixed(1);
      $('#eATa').value = ed.aStart || 0; $('#eATb').value = (ed.aEnd > 0 ? ed.aEnd : ed.aDur);
      $('#eAudioTrim').classList.remove('hidden'); drawATrim();
    } else $('#eAudioTrim').classList.add('hidden');
  };
};
window.drawATrim = function drawATrim() {
  if (!ed || !ed.aDur) return;
  let A = Number($('#eATa').value), B = Number($('#eATb').value);
  if (B - A < 0.3) { if (document.activeElement === $('#eATa')) A = Math.max(0, B - 0.3); else B = Math.min(ed.aDur, A + 0.3); $('#eATa').value = A; $('#eATb').value = B; }
  ed.aStart = A; ed.aEnd = B;
  const p2 = (x) => (x / ed.aDur) * 100;
  $('#eATSel').style.left = p2(A) + '%'; $('#eATSel').style.width = (p2(B) - p2(A)) + '%';
  $('#eATa2').textContent = fmtT(A); $('#eATb2').textContent = fmtT(B);
  $('#eATInfo').textContent = `· ${(B - A).toFixed(1)} s sur ${ed.aDur.toFixed(1)} s`;
};
window.showProps = function showProps() {
  const l = ed.layers[ed.sel];
  $('#eProps').classList.toggle('hidden', !l); if (!l) return;
  $('#eTextProps').classList.toggle('hidden', l.type !== 'text');
  if (l.type === 'text') {
    if (document.activeElement !== $('#eText')) $('#eText').value = l.text;
    document.querySelectorAll('#eFontSeg button').forEach((b) => b.classList.toggle('on', b.dataset.f === l.font));
    document.querySelectorAll('#eSw button').forEach((b) => b.classList.toggle('on', b.dataset.c.toLowerCase() === l.color.toLowerCase()));
    $('#eColor').value = l.color;
    Object.assign($('#eSize'), { min: 0.03, max: 0.4, step: 0.005 }); $('#eSize').value = l.size;
    $('#eSizeV').textContent = Math.round(l.size * 100) + '%';
  } else { Object.assign($('#eSize'), { min: 0.05, max: 3, step: 0.01 }); $('#eSize').value = l.w; $('#eSizeV').textContent = Math.round(l.w * 100) + '%'; }
  const vp = $('#eVidProps'); if (vp) { vp.classList.toggle('hidden', l.type !== 'video'); if (l.type === 'video') $('#eVidSound').checked = (l.mute === false); }
  $('#eRot').value = l.rot || 0; $('#eRotV').textContent = (l.rot || 0) + '°'; rotDialTo(l.rot || 0);
  paintRange($('#eSize')); paintRange($('#eRot'));
  const anim = $('#eAnim'); const isVid = ed.item.kind === 'video';
  anim.classList.toggle('hidden', !isVid);
  if (isVid) {
    const on = !!l.track; $('#eTrackOn').checked = on; $('#eTrackRow').classList.toggle('hidden', !on);
    $('#eTrackN').textContent = (l.track ? l.track.length : 0) + ' point' + ((l.track && l.track.length > 1) ? 's' : '');
    const ton = (l.tStart != null || l.tEnd != null); $('#eTimeOn').checked = ton; $('#eTimeRow').classList.toggle('hidden', !ton);
    if (ton) drawTimeBand(l);
  }
};
window.rotDialTo = function rotDialTo(deg) { const k = $('#eRotKnob'); if (!k) return; const rad = (deg || 0) * Math.PI / 180, R = 16, c = 20; k.style.left = (c + R * Math.sin(rad)) + 'px'; k.style.top = (c - R * Math.cos(rad)) + 'px'; };
window.drawTimeBand = function drawTimeBand(l) {
  if (!ed.dur) return;
  const A = l.tStart != null ? l.tStart : 0, B = l.tEnd != null ? l.tEnd : ed.dur;
  $('#eTa').value = A; $('#eTb').value = B; paintRange($('#eTa')); paintRange($('#eTb'));
  const p = (x) => (x / ed.dur) * 100; $('#eTimeSel').style.left = p(A) + '%'; $('#eTimeSel').style.width = Math.max(0, p(B) - p(A)) + '%';
  $('#eTaV').textContent = fmtT(A); $('#eTbV').textContent = fmtT(B);
};
window.renderHeads = function renderHeads() {
  const box = $('#eHeads'); if (!box) return;
  const heads = S.heads || []; box.innerHTML = '';
  const add = document.createElement('button'); add.className = 'head-thumb add'; add.textContent = '➕'; add.title = 'Importer des têtes';
  add.onclick = async () => { const r = await window.pop.headsAdd(); if (r && r.errors && r.errors.length) toast('⚠️ ' + r.errors[0], 5000); S.heads = (r && r.heads) || S.heads; renderHeads(); };
  box.append(add);
  if (!heads.length) { const e = document.createElement('span'); e.className = 'muted hhint'; e.textContent = 'Importe les têtes de tes potes une fois, et colle-les en 1 clic.'; box.append(e); return; }
  for (const h of heads) {
    const wrap = document.createElement('div'); wrap.className = 'head-thumb';
    const im = new Image(); im.src = h.thumb || h.url; im.title = h.name || 'tête'; im.onclick = () => addLayer({ type: 'img', url: h.url, preview: h.thumb || h.url, x: 0.5, y: 0.5, w: 0.3, rot: 0 });
    const del = document.createElement('button'); del.className = 'head-del'; del.textContent = '✕'; del.title = 'Retirer';
    del.onclick = async (e) => { e.stopPropagation(); S.heads = await window.pop.headsRemove(h.id); renderHeads(); };
    wrap.append(im, del); box.append(wrap);
  }
};
  window.makerInit = function makerInit() {
    if (window.__makerWired) return; window.__makerWired = true;
  $('#eAddText').onclick = () => { addLayer({ type: 'text', text: '', x: 0.5, y: ed.layers.some((l) => l.type === 'text' && l.y < 0.3) ? 0.5 : 0.15, size: 0.1, color: '#ffffff', font: 'impact', rot: 0 }); $('#eText').value = ''; $('#eText').focus(); };
  $('#eAddImg').onclick = async () => {
    const r = await window.pop.pickLayerImage(); if (!r) return;
    if (!r.ok) return toast('❌ ' + r.error, 5000);
    addLayer({ type: 'img', url: r.url, preview: r.local, x: 0.5, y: 0.5, w: 0.35, rot: 0 });
  };
  $('#eAddVid').onclick = async () => {
    const r = await window.pop.pickLayerVideo(); if (!r) return;
    if (!r.ok) return toast('❌ ' + r.error, 5000);
    addLayer({ type: 'video', url: r.url, preview: r.local, x: 0.5, y: 0.5, w: 0.4, rot: 0, mute: false });
  };
  $('#eVidSound').onchange = () => { const l = ed.layers[ed.sel]; if (!l || l.type !== 'video') return; l.mute = !$('#eVidSound').checked; const dd = $('#eStage').querySelectorAll('.elayer')[ed.sel]; const vv = dd && dd.querySelector('video'); if (vv) vv.muted = (l.mute === true); };
  $('#eAddUrlBtn').onclick = () => { $('#eUrlRow').classList.toggle('hidden'); $('#eImgUrl').focus(); };
  $('#eAddImgUrl').onclick = async () => {
    const u = $('#eImgUrl').value.trim(); if (!isLink(u)) return toast('Colle un lien d\'image (https://…)');
    const r = await window.pop.resolve(u); if (!r.ok || r.kind !== 'gif' || !/^https:/.test(r.url)) return toast('❌ Ce lien n\'est pas une image');
    $('#eImgUrl').value = ''; $('#eUrlRow').classList.add('hidden'); addLayer({ type: 'img', url: r.url, x: 0.5, y: 0.5, w: 0.35, rot: 0 });
  };
  $('#eImgUrl').onkeydown = (e) => { if (e.key === 'Enter') $('#eAddImgUrl').click(); };
  $('#eText').oninput = () => { const l = ed.layers[ed.sel]; if (l) { l.text = $('#eText').value; if (l.font === 'caption') $('#eCaption').value = l.text; drawLayers(); } };
  document.querySelectorAll('#eFontSeg button').forEach((b) => b.onclick = () => { const l = ed.layers[ed.sel]; if (l) { l.font = b.dataset.f; drawLayers(); showProps(); } });
  document.querySelectorAll('#eSw button').forEach((b) => b.onclick = () => { const l = ed.layers[ed.sel]; if (l) { l.color = b.dataset.c; drawLayers(); showProps(); } });
  $('#eColor').oninput = () => { const l = ed.layers[ed.sel]; if (l) { l.color = $('#eColor').value; drawLayers(); showProps(); } };
  $('#eSize').oninput = () => { const l = ed.layers[ed.sel]; if (!l) return; if (l.type === 'text') { l.size = Number($('#eSize').value); l.sizeSet = true; } else l.w = Number($('#eSize').value); drawLayers(); showProps(); };
  $('#eRot').oninput = () => { const l = ed.layers[ed.sel]; if (l) { l.rot = Number($('#eRot').value); drawLayers(); showProps(); } };
  $('#eRot').ondblclick = () => { const l = ed.layers[ed.sel]; if (l) { l.rot = 0; drawLayers(); showProps(); } };
  // Molette de rotation : tourne pour viser n'importe quel angle
  (() => {
    const dial = $('#eRotDial'); if (!dial) return;
    const apply = (e) => { const l = ed && ed.layers[ed.sel]; if (!l) return; const r = dial.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; l.rot = Math.round(Math.atan2(e.clientX - cx, -(e.clientY - cy)) * 180 / Math.PI); drawLayers(); showProps(); };
    dial.addEventListener('pointerdown', (e) => { if (!(ed && ed.layers[ed.sel])) return; e.preventDefault(); apply(e); const mv = (ev) => apply(ev); const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    dial.ondblclick = () => { const l = ed && ed.layers[ed.sel]; if (l) { l.rot = 0; drawLayers(); showProps(); } };
  })();
  $('#eDup').onclick = () => { const l = ed.layers[ed.sel]; if (l) addLayer({ ...l, x: Math.min(1, l.x + 0.05), y: Math.min(1, l.y + 0.05), font: l.font === 'caption' ? 'round' : l.font }); };
  $('#eDel').onclick = () => { if (ed.sel < 0) return; const l = ed.layers[ed.sel]; if (l.font === 'caption') $('#eCaption').value = ''; ed.layers.splice(ed.sel, 1); ed.sel = -1; drawLayers(); showProps(); };
  $('#eTrackOn').onchange = () => { const l = ed.layers[ed.sel]; if (!l) return; if ($('#eTrackOn').checked) { if (!l.track) l.track = []; pauseVid(); } else delete l.track; drawLayers(); showProps(); };
  $('#eTrackAdd').onclick = () => {
    const l = ed.layers[ed.sel], v = $('#eMedia video'); if (!l || !v) return;
    if (!l.track) l.track = [];
    const t = +v.currentTime.toFixed(2); const pt = { t, x: +l.x.toFixed(3), y: +l.y.toFixed(3) };
    if (l.type !== 'text') pt.w = +l.w.toFixed(3); // on enregistre la taille choisie à cet instant
    const near = l.track.findIndex((k) => Math.abs(k.t - t) < 0.15);
    if (near >= 0) l.track[near] = pt; else l.track.push(pt);
    l.track.sort((a, b) => a.t - b.t);
    toast('📍 Point à ' + fmtT(t) + ' (' + l.track.length + ')', 1400); showProps();
  };
  $('#eTrackClear').onclick = () => { const l = ed.layers[ed.sel]; if (!l) return; l.track = []; drawLayers(); showProps(); };
  $('#eTimeOn').onchange = () => { const l = ed.layers[ed.sel], v = $('#eMedia video'); if (!l) return; if ($('#eTimeOn').checked) { const s = v ? +v.currentTime.toFixed(1) : 0; l.tStart = s; l.tEnd = Math.min(ed.dur || s + 2, s + 2); } else { delete l.tStart; delete l.tEnd; } drawLayers(); showProps(); };
  $('#eTa').oninput = () => { const l = ed.layers[ed.sel]; if (!l) return; let A = Number($('#eTa').value), B = Number($('#eTb').value); if (A > B - 0.2) A = Math.max(0, B - 0.2); l.tStart = +A.toFixed(1); drawTimeBand(l); const v = $('#eMedia video'); if (v) { pauseVid(); v.currentTime = A; tickLayers(); } };
  $('#eTb').oninput = () => { const l = ed.layers[ed.sel]; if (!l) return; let A = Number($('#eTa').value), B = Number($('#eTb').value); if (B < A + 0.2) B = Math.min(ed.dur, A + 0.2); l.tEnd = +B.toFixed(1); drawTimeBand(l); const v = $('#eMedia video'); if (v) { pauseVid(); v.currentTime = B; tickLayers(); } };
  // --- Bibliothèque de têtes de potes ---
  $('#eHeadsBtn').onclick = () => { const box = $('#eHeads'); box.classList.toggle('hidden'); if (!box.classList.contains('hidden')) renderHeads(); };
  $('#eTrimA').oninput = () => { drawTrim(); const v = $('#eMedia video'); if (v) v.currentTime = ed.start; };
  $('#eTrimB').oninput = () => { drawTrim(); const v = $('#eMedia video'); if (v) v.currentTime = Math.max(ed.start, ed.end - 1); };
  $('#eTrimReset').onclick = () => { $('#eTrimA').value = 0; $('#eTrimB').value = ed.dur; drawTrim(); };
  const setAudio = (url, local) => { ed.audio = url; ed._audioLocal = local || url; ed.aStart = 0; ed.aEnd = 0; ed.aDur = 0; $('#eAudioTrim').classList.add('hidden'); loadAudioDur(url); drawAudio(); };
  const addSoundFromPC = async () => { const r = await window.pop.pickAudio(); if (!r) return; if (!r.ok) return toast('❌ ' + r.error, 5000); setAudio(r.url, r.local); };
  $('#eAddAudio').onclick = addSoundFromPC;
  $('#eAddSoundBtn').onclick = addSoundFromPC;
  $('#eAddAudioUrl').onclick = () => { $('#eAudioUrlRow').classList.toggle('hidden'); $('#eAudioUrl').focus(); };
  $('#eAudioUrlOk').onclick = async () => { const u = $('#eAudioUrl').value.trim(); if (!isLink(u)) return toast('Colle un lien de son (https://…)'); const r = await window.pop.resolve(u); if (!r.ok || r.kind !== 'sound' || !/^https:/.test(r.url)) return toast('❌ Ce lien n\'est pas un son'); $('#eAudioUrl').value = ''; $('#eAudioUrlRow').classList.add('hidden'); setAudio(r.url); };
  $('#eAudioUrl').onkeydown = (e) => { if (e.key === 'Enter') $('#eAudioUrlOk').click(); };
  $('#eAudioDel').onclick = () => { stopAudioPreview(); ed.audio = ''; ed.aStart = ed.aEnd = ed.aDur = 0; $('#eAudioTrim').classList.add('hidden'); drawAudio(); };
  $('#eATa').oninput = () => { drawATrim(); };
  $('#eATb').oninput = () => { drawATrim(); };
  $('#eATReset').onclick = () => { $('#eATa').value = 0; $('#eATb').value = ed.aDur; drawATrim(); };
  $('#eAudioPlay').onclick = () => { if (audioPrev && !audioPrev.paused) { stopAudioPreview(); } else { audioPrev = new Audio(ed._audioLocal || ed.audio); audioPrev.volume = ed.vol; audioPrev.onended = () => { $('#eAudioPlay').textContent = '▶ Écouter'; }; audioPrev.play().catch(() => {}); $('#eAudioPlay').textContent = '⏸ Stop'; } };
    document.body.classList.add('edittools');
  };
  if (window.__baseReady) window.makerInit();
})();
