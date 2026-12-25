'use strict';

/**
 * Cikka Club — Photorealistic 3D Cinema-4D / Octane Visual Compositor (1080×1350 logical, scales to 2160×2700 HD)
 * ZERO cartoon vector shapes. Composites razor-sharp CRED / Apple / PhonePe editorial typography,
 * multi-stop atmospheric studio lighting gradients, official Cikka Club logo & Sujal PFP,
 * and live Empty-Screen / Screenshot drop-zones directly onto 10 ray-traced 3D studio renders.
 */

(function (global) {
  const BASE_W = 1080;
  const BASE_H = 1350;

  const SANS = '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const POPPINS = '"Poppins", "Plus Jakarta Sans", "Inter", sans-serif';
  const DISPLAY = '"Space Grotesk", "Plus Jakarta Sans", "Inter", sans-serif';
  const SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';
  const MONO = '"JetBrains Mono", ui-monospace, monospace';

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapTextLines(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const out = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(''); continue; }
      let line = '';
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (ctx.measureText(candidate).width <= maxWidth) line = candidate;
        else { if (line) out.push(line); line = word; }
      }
      if (line) out.push(line);
    }
    return out;
  }

  function drawStyledLines(ctx, text, x, y, maxWidth, lineHeight, opts = {}) {
    const {
      align = 'left',
      baseFont = `500 62px ${SANS}`,
      boldFont = `800 62px ${SANS}`,
      baseColor = '#FFFFFF',
      accentColor = '#4ADE80',
      strikeColor = '#4ADE80',
    } = opts;

    const paragraphs = String(text || '').split('\n');
    const builtLines = [];
    for (const para of paragraphs) {
      const tokens = [];
      const regex = /(\*[^*]+\*|~[^~]+~|[^*~]+)/g;
      let match;
      while ((match = regex.exec(para)) !== null) {
        const seg = match[0];
        let kind = 'normal';
        let inner = seg;
        if (seg.startsWith('*') && seg.endsWith('*')) { kind = 'accent'; inner = seg.slice(1, -1); }
        else if (seg.startsWith('~') && seg.endsWith('~')) { kind = 'strike'; inner = seg.slice(1, -1); }
        for (const w of inner.split(/\s+/).filter(Boolean)) tokens.push({ word: w, kind });
      }

      let line = [];
      let lineW = 0;
      for (const tok of tokens) {
        ctx.font = tok.kind === 'accent' ? boldFont : baseFont;
        const spaceW = line.length ? ctx.measureText(' ').width : 0;
        const w = ctx.measureText(tok.word).width;
        if (line.length && lineW + spaceW + w > maxWidth) {
          builtLines.push({ tokens: line, width: lineW });
          line = [{ ...tok, w }];
          lineW = w;
        } else {
          line.push({ ...tok, w, spaceW });
          lineW += spaceW + w;
        }
      }
      if (line.length) builtLines.push({ tokens: line, width: lineW });
    }

    let cy = y;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    for (const line of builtLines) {
      let cx = align === 'center' ? x - line.width / 2 : align === 'right' ? x - line.width : x;
      for (const tok of line.tokens) {
        if (tok.spaceW) cx += tok.spaceW;
        ctx.font = tok.kind === 'accent' ? boldFont : baseFont;
        ctx.fillStyle = tok.kind === 'accent' ? accentColor : baseColor;
        ctx.fillText(tok.word, cx, cy);

        if (tok.kind === 'strike') {
          ctx.save();
          ctx.strokeStyle = strikeColor;
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          const midY = cy - lineHeight * 0.27;
          ctx.beginPath();
          ctx.moveTo(cx - 4, midY + 4);
          ctx.bezierCurveTo(cx + tok.w * 0.3, midY - 12, cx + tok.w * 0.65, midY + 12, cx + tok.w + 4, midY - 5);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, midY + 10);
          ctx.bezierCurveTo(cx + tok.w * 0.4, midY - 4, cx + tok.w * 0.75, midY + 8, cx + tok.w + 2, midY - 11);
          ctx.stroke();
          ctx.restore();
        }
        cx += tok.w;
      }
      cy += lineHeight;
    }
    return cy;
  }

  function drawEditorialInline(ctx, text, x, y, size, color, align = 'left') {
    const parts = [];
    const regex = /(\*[^*]+\*|[^*]+)/g;
    let m;
    while ((m = regex.exec(String(text || ''))) !== null) {
      const s = m[0];
      if (s.startsWith('*') && s.endsWith('*')) parts.push({ text: s.slice(1, -1), italic: true });
      else parts.push({ text: s, italic: false });
    }

    let totalW = 0;
    for (const p of parts) {
      ctx.font = p.italic ? `italic 400 ${Math.round(size * 1.18)}px ${SERIF}` : `600 ${size}px ${SANS}`;
      p.w = ctx.measureText(p.text).width;
      totalW += p.w;
    }

    let cx = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (const p of parts) {
      ctx.font = p.italic ? `italic 400 ${Math.round(size * 1.18)}px ${SERIF}` : `600 ${size}px ${SANS}`;
      ctx.fillText(p.text, cx, y);
      cx += p.w;
    }
  }

  function get3DImage(key) {
    const imgs = global.CIKKASTUDIO_3D_IMGS || {};
    const img = imgs[key];
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  /**
   * Draws a photorealistic 3D Cinema-4D / Octane artwork cleanly into 1080x1350
   * with optional vertical shift + seamless multi-stop studio sky extension & lighting bloom!
   */
  function draw3DBackdrop(ctx, artKey, opts = {}) {
    const {
      shiftY = 0,
      scale = 1,
      topFill = '#07070B',
      topScrimStops = null,
      bottomScrimStops = null,
      tintOverlay = null,
    } = opts;

    ctx.fillStyle = topFill;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    const img = get3DImage(artKey);
    if (img) {
      const imgR = img.naturalWidth / img.naturalHeight;
      const boxR = BASE_W / BASE_H;
      let dw, dh;
      if (imgR > boxR) {
        dh = BASE_H * scale;
        dw = dh * imgR;
      } else {
        dw = BASE_W * scale;
        dh = dw / imgR;
      }
      const dx = (BASE_W - dw) / 2;
      const dy = (BASE_H - dh) / 2 + shiftY;
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    if (tintOverlay) {
      ctx.save();
      tintOverlay(ctx);
      ctx.restore();
    }

    if (topScrimStops) {
      const g = ctx.createLinearGradient(0, 0, 0, BASE_H * 0.56);
      for (const [pos, col] of topScrimStops) g.addColorStop(pos, col);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, BASE_W, BASE_H * 0.56);
    }

    if (bottomScrimStops) {
      const g = ctx.createLinearGradient(0, BASE_H * 0.68, 0, BASE_H);
      for (const [pos, col] of bottomScrimStops) g.addColorStop(pos, col);
      ctx.fillStyle = g;
      ctx.fillRect(0, BASE_H * 0.68, BASE_W, BASE_H * 0.32);
    }
  }

  function drawCikkaLogoMark(ctx, cx, cy, size) {
    const logoImg =
      (global.CIKKABRAND_IMGS && global.CIKKABRAND_IMGS.cikkaMark) ||
      (global.CIKKABRAND_IMGS && global.CIKKABRAND_IMGS.cikka);
    ctx.save();
    ctx.translate(cx, cy);
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      // Background-less, bigger floating Cikka mark inside studio posters
      const h = size * 1.25;
      const w = h * (logoImg.naturalWidth / logoImg.naturalHeight);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(logoImg, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#8B5CF6';
      ctx.font = `700 ${Math.round(size * 0.56)}px ${POPPINS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CK', 0, 1);
    }
    ctx.restore();
  }

  function drawStoreBadges(ctx, x, y, dark = false) {
    const badges = [
      { top: 'Download on the', main: 'App Store' },
      { top: 'GET IT ON', main: 'Google Play' },
    ];
    let cx = x;
    for (const b of badges) {
      ctx.save();
      roundRect(ctx, cx, y, 134, 42, 10);
      ctx.fillStyle = dark ? 'rgba(9, 9, 14, 0.85)' : 'rgba(255, 255, 255, 0.92)';
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = dark ? '#FFFFFF' : '#09090B';
      ctx.beginPath();
      ctx.arc(cx + 20, y + 21, 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.72)' : '#71717A';
      ctx.font = `500 8px ${SANS}`;
      ctx.fillText(b.top, cx + 34, y + 15);
      ctx.fillStyle = dark ? '#FFFFFF' : '#09090B';
      ctx.font = `700 13.5px ${SANS}`;
      ctx.fillText(b.main, cx + 34, y + 31);
      ctx.restore();
      cx += 144;
    }
  }

  // Refined Titanium iPhone frame (used on Budgeta dual-phone showcase over real 3D liquid chrome!)
  function drawPhoneMockup(ctx, opts) {
    const {
      cx, cy, w = 264, h = 530, angleDeg = 0,
      frameTone = 'titanium-dark', screenBg = '#F8FAFC', screenMode = 'guide',
      screenImg = null, screenPanY = 0, screenZoom = 1,
      slotNumber = 1, slotLabel = 'Cikka App Screen', shadowOpacity = 0.55,
    } = opts;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);

    const x = -w / 2;
    const y = -h / 2;
    const outerR = Math.round(w * 0.15);
    const bezel = Math.round(w * 0.038);
    const innerR = Math.max(12, outerR - bezel);

    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${shadowOpacity})`;
    ctx.shadowBlur = 70;
    ctx.shadowOffsetX = angleDeg >= 0 ? 16 : -16;
    ctx.shadowOffsetY = 34;
    roundRect(ctx, x, y, w, h, outerR);
    ctx.fillStyle = '#050507';
    ctx.fill();
    ctx.restore();

    const frameGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (frameTone === 'titanium-silver') {
      frameGrad.addColorStop(0, '#F1F5F9'); frameGrad.addColorStop(0.45, '#94A3B8'); frameGrad.addColorStop(1, '#E2E8F0');
    } else {
      frameGrad.addColorStop(0, '#71717A'); frameGrad.addColorStop(0.25, '#18181B'); frameGrad.addColorStop(0.55, '#52525B'); frameGrad.addColorStop(1, '#09090B');
    }
    roundRect(ctx, x, y, w, h, outerR);
    ctx.fillStyle = frameGrad;
    ctx.fill();

    roundRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, outerR - 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const oledPad = Math.max(4, Math.round(w * 0.014));
    roundRect(ctx, x + oledPad, y + oledPad, w - oledPad * 2, h - oledPad * 2, outerR - oledPad);
    ctx.fillStyle = '#060608';
    ctx.fill();

    const sx = x + bezel, sy = y + bezel, sw = w - bezel * 2, sh = h - bezel * 2;
    ctx.save();
    roundRect(ctx, sx, sy, sw, sh, innerR);
    ctx.clip();

    const isDarkScreen = screenBg.toLowerCase().startsWith('#0') || screenBg.toLowerCase().startsWith('#1');
    ctx.fillStyle = isDarkScreen ? '#0F1016' : '#FAFAFC';
    ctx.fillRect(sx, sy, sw, sh);

    if (screenImg) {
      const imgR = screenImg.naturalWidth / screenImg.naturalHeight;
      const boxR = sw / sh;
      let dw, dh;
      if (imgR > boxR) { dh = sh * screenZoom; dw = dh * imgR; }
      else { dw = sw * screenZoom; dh = dw / imgR; }
      ctx.drawImage(screenImg, sx + (sw - dw) / 2, sy + (sh - dh) / 2 + screenPanY * (sh * 0.25), dw, dh);
    } else if (screenMode === 'guide') {
      const pad = sw * 0.1;
      const boxY = sy + sh * 0.24;
      const boxH = sh * 0.48;
      roundRect(ctx, sx + pad, boxY, sw - pad * 2, boxH, 18);
      ctx.fillStyle = isDarkScreen ? 'rgba(255,255,255,0.04)' : 'rgba(9,9,11,0.025)';
      ctx.fill();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = isDarkScreen ? 'rgba(255,255,255,0.18)' : 'rgba(9,9,11,0.16)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(11, Math.round(sw * 0.04))}px ${MONO}`;
      ctx.fillStyle = isDarkScreen ? 'rgba(255,255,255,0.6)' : 'rgba(9,9,11,0.5)';
      ctx.fillText(`SCREEN 0${slotNumber}`, 0, boxY + boxH * 0.42);
      ctx.font = `500 ${Math.max(11, Math.round(sw * 0.045))}px ${SANS}`;
      ctx.fillStyle = isDarkScreen ? 'rgba(255,255,255,0.85)' : 'rgba(9,9,11,0.78)';
      wrapTextLines(ctx, slotLabel, sw - pad * 2.6).slice(0, 2).forEach((l, i) => ctx.fillText(l, 0, boxY + boxH * 0.56 + i * 20));
    }

    // Dynamic Island
    const diW = sw * 0.30, diH = Math.max(16, sw * 0.072);
    roundRect(ctx, -diW / 2, sy + sw * 0.036, diW, diH, diH / 2);
    ctx.fillStyle = '#050507';
    ctx.fill();

    // Subtle glass glare
    const sheen = ctx.createLinearGradient(sx, sy, sx + sw * 0.7, sy + sh * 0.4);
    sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(sx, sy, sw, sh);

    ctx.restore();
    ctx.restore();
  }

  // Frosted Glass Empty UI Card Slot (for Theme 2 screen-slot variants over 3D photography!)
  function drawEmptyCardSlot(ctx, opts) {
    const { x, y, w, h, r = 26, dark = false, screenMode = 'guide', screenImg = null, slotNumber = 1, slotLabel = 'Cikka App UI', screenPanY = 0, screenZoom = 1 } = opts;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 20;
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = dark ? 'rgba(15, 14, 24, 0.84)' : 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, w, h, r);
    ctx.clip();

    if (screenImg) {
      const imgR = screenImg.naturalWidth / screenImg.naturalHeight;
      const boxR = w / h;
      let dw, dh;
      if (imgR > boxR) { dh = h * screenZoom; dw = dh * imgR; }
      else { dw = w * screenZoom; dh = dw / imgR; }
      ctx.drawImage(screenImg, x + (w - dw) / 2, y + (h - dh) / 2 + screenPanY * (h * 0.25), dw, dh);
    } else if (screenMode === 'guide') {
      const p = 20;
      roundRect(ctx, x + p, y + p, w - p * 2, h - p * 2, Math.max(10, r - 8));
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = dark ? 'rgba(221,214,254,0.42)' : 'rgba(109,40,217,0.25)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 13px ${MONO}`;
      ctx.fillStyle = dark ? 'rgba(237,233,254,0.85)' : 'rgba(76,29,149,0.68)';
      ctx.fillText(`EMPTY SCREEN 0${slotNumber}`, x + w / 2, y + h / 2 - 14);
      ctx.font = `500 16px ${SANS}`;
      ctx.fillStyle = dark ? '#FFFFFF' : '#18181B';
      ctx.fillText(slotLabel, x + w / 2, y + h / 2 + 14);
    }
    ctx.restore();

    roundRect(ctx, x, y, w, h, r);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // ===========================================================================
  // THEME 1: CRED VIOLET & 3D METAL (Zero cartoons — 6 bespoke photorealistic 3D renders!)
  // ===========================================================================
  function renderAjoPro(ctx, post, runtime) {
    const v = post.variant || 'deep-pedestal';
    const artMap = {
      'deep-pedestal': { art: 'cmp-03', dark: true, shiftY: 65 },
      'deep-coins': { art: 'cmp-15', dark: false, shiftY: 0 },
      'white-orbit': { art: 'per-d1', dark: false, shiftY: 0 },
      'lavender-slot': { art: 'cmp-12', dark: true, shiftY: 20 },
      'lilac-terminal': { art: 'per-d3', dark: false, shiftY: 0 },
      'deep-phone': { art: 'cmp-06', dark: false, shiftY: 145 },
    };
    const spec = artMap[v] || artMap['deep-pedestal'];

    draw3DBackdrop(ctx, spec.art, {
      shiftY: spec.shiftY,
      topFill: spec.dark ? '#07060D' : '#FBFBFF',
      tintOverlay: (c) => {
        // Multi-stop CRED / royal-violet atmospheric lighting glaze
        const rad = c.createRadialGradient(BASE_W * 0.85, BASE_H * 0.12, 20, BASE_W * 0.85, BASE_H * 0.12, 680);
        if (spec.dark) {
          rad.addColorStop(0, 'rgba(139, 92, 246, 0.34)');
          rad.addColorStop(0.55, 'rgba(76, 29, 149, 0.14)');
          rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          rad.addColorStop(0, 'rgba(139, 92, 246, 0.14)');
          rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        c.fillStyle = rad;
        c.fillRect(0, 0, BASE_W, BASE_H);
      },
      topScrimStops: spec.dark
        ? [[0, 'rgba(7, 6, 13, 0.94)'], [0.58, 'rgba(15, 8, 34, 0.72)'], [1, 'rgba(15, 8, 34, 0)']]
        : [[0, 'rgba(255, 255, 255, 0.95)'], [0.62, 'rgba(250, 250, 255, 0.65)'], [1, 'rgba(255, 255, 255, 0)']],
      bottomScrimStops: spec.dark
        ? [[0, 'rgba(7, 6, 13, 0)'], [1, 'rgba(7, 6, 13, 0.82)']]
        : [[0, 'rgba(255, 255, 255, 0)'], [1, 'rgba(244, 244, 248, 0.65)']],
    });

    // Top bar: Cikka real logo pill + wordmark
    drawCikkaLogoMark(ctx, 108, 92, 46, 'badge');
    ctx.font = `700 28px ${SANS}`;
    ctx.fillStyle = spec.dark ? '#FFFFFF' : '#09090B';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(post.kicker || 'cikka.', 146, 93);

    // Subtle top-right glass index pill
    roundRect(ctx, BASE_W - 238, 70, 152, 44, 22);
    ctx.fillStyle = spec.dark ? 'rgba(255,255,255,0.1)' : 'rgba(9,9,11,0.06)';
    ctx.fill();
    ctx.strokeStyle = spec.dark ? 'rgba(255,255,255,0.2)' : 'rgba(9,9,11,0.1)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = `600 16px ${MONO}`;
    ctx.fillStyle = spec.dark ? '#E4E4E7' : '#27272A';
    ctx.textAlign = 'center';
    ctx.fillText(post.ctaText || 'cikka.club', BASE_W - 162, 93);

    // Monumental CRED Editorial Headline
    const isCentered = v === 'deep-coins';
    const nextY = drawStyledLines(
      ctx,
      post.headline,
      isCentered ? BASE_W / 2 : 86,
      v === 'deep-phone' ? 215 : 245,
      900,
      v === 'deep-phone' ? 74 : 84,
      {
        align: isCentered ? 'center' : 'left',
        baseFont: `600 ${v === 'deep-phone' ? 62 : 70}px ${SANS}`,
        boldFont: `800 ${v === 'deep-phone' ? 64 : 72}px ${SANS}`,
        baseColor: spec.dark ? '#FFFFFF' : '#09090B',
        accentColor: spec.dark ? '#A78BFA' : '#6D28D9',
        strikeColor: '#34D399',
      }
    );

    ctx.font = `400 28px ${SANS}`;
    ctx.fillStyle = spec.dark ? 'rgba(255,255,255,0.78)' : '#52525B';
    ctx.textAlign = isCentered ? 'center' : 'left';
    ctx.textBaseline = 'alphabetic';
    wrapTextLines(ctx, post.subline, 800).slice(0, 2).forEach((l, i) =>
      ctx.fillText(l, isCentered ? BASE_W / 2 : 86, nextY + 26 + i * 38)
    );

    // Bottom signature bar (high-contrast pill when on dark pedestal base)
    if (post.showStoreBadges) {
      drawStoreBadges(ctx, 86, BASE_H - 96, spec.dark || v === 'deep-phone');
    } else {
      ctx.font = `600 20px ${MONO}`;
      ctx.fillStyle = spec.dark ? 'rgba(255,255,255,0.85)' : '#18181B';
      ctx.textAlign = 'left';
      ctx.fillText((post.footerLeft || 'cikka.club').toUpperCase(), 86, BASE_H - 64);
    }
    ctx.font = `500 20px ${SANS}`;
    ctx.fillStyle = spec.dark || v === 'deep-phone' ? 'rgba(255,255,255,0.88)' : '#52525B';
    ctx.textAlign = 'right';
    ctx.fillText(post.footerRight || 'No T&C gimmicks', BASE_W - 86, BASE_H - 64);
  }

  // ===========================================================================
  // THEME 2: INCUBONICS CRYSTAL PILLARS & GLASS 3D
  // ===========================================================================
  function renderIncubonics(ctx, post, runtime) {
    const v = post.variant || 'beams-up';

    if (v === 'beams-up' || v === 'beams-full') {
      // REAL ray-traced 7 glowing crystal-glass monolith pillars!
      draw3DBackdrop(ctx, 'cmp-15', {
        shiftY: 0,
        topFill: '#FFFFFF',
        topScrimStops: [[0, 'rgba(255,255,255,0.96)'], [0.72, 'rgba(255,255,255,0.68)'], [1, 'rgba(255,255,255,0)']],
      });

      drawCikkaLogoMark(ctx, BASE_W / 2 - 74, 96, 36, 'direct');
      ctx.font = `600 22px ${SANS}`;
      ctx.fillStyle = '#1E1B4B';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(post.kicker || 'cikka.club', BASE_W / 2 - 46, 97);

      const lines = wrapTextLines(ctx, post.headline, 880);
      const headG = ctx.createLinearGradient(0, 220, 0, 480);
      headG.addColorStop(0, '#09090B');
      headG.addColorStop(1, '#4C1D95');
      ctx.fillStyle = headG;
      ctx.font = `800 90px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      lines.forEach((l, i) => ctx.fillText(l, BASE_W / 2, 290 + i * 98));

      const afterH = 290 + lines.length * 98 + 8;
      ctx.font = `400 27px ${SANS}`;
      ctx.fillStyle = '#52525B';
      const subLines = wrapTextLines(ctx, post.subline, 760);
      subLines.forEach((l, i) => ctx.fillText(l, BASE_W / 2, afterH + i * 38));

      if (v === 'beams-up') {
        const py = afterH + subLines.length * 38 + 34;
        roundRect(ctx, BASE_W / 2 - 135, py, 270, 58, 29);
        ctx.fillStyle = '#09090B';
        ctx.fill();
        ctx.font = `600 22px ${SANS}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(post.ctaText || 'cikka.club', BASE_W / 2, py + 29);
      } else {
        roundRect(ctx, 86, BASE_H - 136, BASE_W - 172, 66, 33);
        ctx.fillStyle = 'rgba(9, 9, 14, 0.88)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.stroke();
        ctx.font = `600 22px ${SANS}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(post.ctaText || 'Explore Cikka Mall', 124, BASE_H - 103);
        ctx.textAlign = 'right';
        ctx.fillText(post.footerLeft || 'cikka.club', BASE_W - 124, BASE_H - 103);
      }
    } else if (v === 'diag-glow') {
      // REAL floating stacked titanium + frosted glass optical slabs!
      draw3DBackdrop(ctx, 'per-d5', {
        topFill: '#FFFFFF',
        tintOverlay: (c) => {
          const w = c.createRadialGradient(BASE_W * 0.82, BASE_H * 0.12, 30, BASE_W * 0.8, BASE_H * 0.14, 720);
          w.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
          w.addColorStop(1, 'rgba(255, 255, 255, 0)');
          c.fillStyle = w;
          c.fillRect(0, 0, BASE_W, BASE_H);
        },
        topScrimStops: [[0, 'rgba(255,255,255,0.88)'], [1, 'rgba(255,255,255,0)']],
      });

      drawCikkaLogoMark(ctx, 102, 94, 38, 'direct');
      ctx.font = `600 22px ${SANS}`;
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(post.footerLeft || 'cikka.club', 132, 95);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#52525B';
      ctx.fillText(post.footerRight || '@schoubisa', BASE_W - 86, 95);

      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(86, 200); ctx.lineTo(200, 200); ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `700 24px ${MONO}`;
      ctx.fillStyle = '#5B21B6';
      ctx.fillText((post.kicker || 'BANK POINTS REALITY').toUpperCase(), 86, 246);

      ctx.font = `700 54px ${SANS}`;
      ctx.fillStyle = '#09090B';
      wrapTextLines(ctx, post.headline, 900).forEach((l, i) => ctx.fillText(l, 86, 326 + i * 68));

      roundRect(ctx, BASE_W - 290, BASE_H - 122, 204, 56, 28);
      ctx.fillStyle = '#09090B';
      ctx.fill();
      ctx.font = `600 20px ${SANS}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(post.ctaText || 'cikka.club', BASE_W - 188, BASE_H - 94);
    } else if (v === 'vivid-card') {
      // Interlocking chrome & amethyst glass 3D backdrop with rich royal-violet wash + Frosted Empty Screen Card!
      draw3DBackdrop(ctx, 'per-d7', {
        topFill: '#5B21B6',
        tintOverlay: (c) => {
          const vg = c.createLinearGradient(0, 0, BASE_W, BASE_H);
          vg.addColorStop(0, 'rgba(91, 33, 182, 0.86)');
          vg.addColorStop(0.55, 'rgba(109, 40, 217, 0.72)');
          vg.addColorStop(1, 'rgba(46, 16, 101, 0.88)');
          c.fillStyle = vg;
          c.fillRect(0, 0, BASE_W, BASE_H);
        },
      });

      drawCikkaLogoMark(ctx, 108, 98, 44, 'badge');
      ctx.font = `600 24px ${SANS}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(post.kicker || 'cikka.club', 144, 99);

      ctx.textBaseline = 'alphabetic';
      ctx.font = `400 26px ${SANS}`;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      wrapTextLines(ctx, post.subline, 405).forEach((l, i) => ctx.fillText(l, 86, 240 + i * 38));

      roundRect(ctx, 86, 470, 250, 56, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.font = `600 22px ${SANS}`;
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(post.ctaText || 'cikka.club', 211, 498);

      drawEmptyCardSlot(ctx, {
        x: 560, y: 112, w: 434, h: 530, r: 28, dark: false,
        screenMode: runtime.screenMode, screenImg: runtime.screens[0] || null,
        screenPanY: runtime.screenPanY, screenZoom: runtime.screenZoom,
        slotNumber: 1, slotLabel: (post.screenLabels && post.screenLabels[0]) || 'Cikka App Preview',
      });

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `800 98px ${SANS}`;
      ctx.fillStyle = '#FFFFFF';
      const bLines = wrapTextLines(ctx, post.headline, 900);
      const startY = BASE_H - 92 - (bLines.length - 1) * 108;
      bLines.forEach((l, i) => ctx.fillText(l, 86, startY + i * 108));
    } else {
      // Dark CRED Obsidian 3D ('obsidian-tilt' or 'obsidian-sheen') using real cmp-03 & cmp-12!
      draw3DBackdrop(ctx, v === 'obsidian-tilt' ? 'cmp-03' : 'cmp-12', {
        topFill: '#050508',
        tintOverlay: (c) => {
          const g1 = c.createRadialGradient(BASE_W * 0.85, BASE_H * 0.1, 20, BASE_W * 0.85, BASE_H * 0.1, 640);
          g1.addColorStop(0, 'rgba(139, 92, 246, 0.36)');
          g1.addColorStop(1, 'rgba(5, 5, 8, 0)');
          c.fillStyle = g1;
          c.fillRect(0, 0, BASE_W, BASE_H);
        },
        topScrimStops: [[0, 'rgba(5,5,8,0.92)'], [0.65, 'rgba(5,5,8,0.58)'], [1, 'rgba(5,5,8,0)']],
      });

      drawCikkaLogoMark(ctx, 108, 94, 42, 'badge');
      ctx.font = `600 22px ${SANS}`;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(post.kicker || 'cikka.club', 142, 95);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillText(post.footerRight || '@cikkaclub', BASE_W - 86, 95);

      if (v === 'obsidian-tilt') {
        const rawLines = String(post.headline || '').split('\n');
        let hy = 278;
        for (const line of rawLines) {
          if (line.includes('[') && line.includes(']')) {
            const tag = line.match(/\[([^\]]+)\]/)[1];
            ctx.save();
            ctx.translate(450, hy - 28);
            ctx.rotate(-0.14);
            roundRect(ctx, -142, -42, 284, 80, 40);
            ctx.fillStyle = '#7C3AED';
            ctx.fill();
            ctx.font = `700 42px ${SANS}`;
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(tag, 0, 2);
            ctx.restore();
          } else {
            ctx.font = `800 84px ${SANS}`;
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(line, BASE_W - 86, hy);
          }
          hy += 96;
        }
        ctx.font = `400 26px ${SANS}`;
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.textAlign = 'left';
        wrapTextLines(ctx, post.subline, 440).forEach((l, i) => ctx.fillText(l, 86, 595 + i * 38));

        drawEmptyCardSlot(ctx, {
          x: 86, y: 830, w: 425, h: 420, r: 26, dark: true,
          screenMode: runtime.screenMode, screenImg: runtime.screens[0] || null,
          screenPanY: runtime.screenPanY, screenZoom: runtime.screenZoom,
          slotNumber: 1, slotLabel: (post.screenLabels && post.screenLabels[0]) || 'Cards Screen 1',
        });
        drawEmptyCardSlot(ctx, {
          x: 545, y: 710, w: 448, h: 540, r: 26, dark: false,
          screenMode: runtime.screenMode, screenImg: runtime.screens[1] || null,
          screenPanY: runtime.screenPanY, screenZoom: runtime.screenZoom,
          slotNumber: 2, slotLabel: (post.screenLabels && post.screenLabels[1]) || 'Cikka Mall Screen 2',
        });
      } else {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = `800 88px ${SANS}`;
        ctx.fillStyle = '#FFFFFF';
        wrapTextLines(ctx, post.headline, 840).forEach((l, i) => ctx.fillText(l, 86, 295 + i * 98));

        drawEmptyCardSlot(ctx, {
          x: 86, y: 735, w: 430, h: 505, r: 26, dark: false,
          screenMode: runtime.screenMode, screenImg: runtime.screens[0] || null,
          screenPanY: runtime.screenPanY, screenZoom: runtime.screenZoom,
          slotNumber: 1, slotLabel: (post.screenLabels && post.screenLabels[0]) || 'Dashboard Preview',
        });

        // Subtle dark frosted readability card behind right-side copy over 3D metal dial
        ctx.save();
        roundRect(ctx, 540, 735, 454, 360, 26);
        ctx.fillStyle = 'rgba(7, 7, 12, 0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();

        ctx.font = `400 27px ${SANS}`;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        wrapTextLines(ctx, post.subline, 396).forEach((l, i) => ctx.fillText(l, 570, 804 + i * 42));

        roundRect(ctx, 540, 1130, 260, 60, 30);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.font = `700 22px ${SANS}`;
        ctx.fillStyle = '#09090B';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(post.ctaText || 'cikka.club', 670, 1160);
      }
    }
  }

  // ===========================================================================
  // THEME 3: BUDGETA LIQUID CHROME RIBBON 3D (Real Ray-Traced Liquid Mercury Ribbon!)
  // ===========================================================================
  function renderBudgeta(ctx, post, runtime) {
    // 1. REAL Octane ray-traced liquid-mercury chrome & translucent electric-violet glass ribbon!
    draw3DBackdrop(ctx, 'cmp-18', {
      shiftY: -30,
      scale: 1.06,
      topFill: '#040406',
      topScrimStops: [[0, 'rgba(4,4,6,0.92)'], [0.35, 'rgba(4,4,6,0.35)'], [1, 'rgba(4,4,6,0)']],
      bottomScrimStops: [[0, 'rgba(4,4,6,0)'], [1, 'rgba(4,4,6,0.75)']],
    });

    // 2. Top Editorial Header
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `500 22px ${SANS}`;
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.fillText(post.kicker || 'The real credit card problem', 68, 76);

    const hGrad = ctx.createLinearGradient(68, 90, 720, 150);
    hGrad.addColorStop(0, '#FFFFFF');
    hGrad.addColorStop(1, '#C4B5FD');
    ctx.fillStyle = hGrad;
    ctx.font = `600 60px ${SANS}`;
    ctx.fillText(post.headline || 'Problem & Solution', 68, 142);

    // 3. Problem (Frosted Electric Violet) & Solution (Crisp Porcelain White) Bento Cards
    ctx.save();
    ctx.shadowColor = 'rgba(109, 40, 217, 0.35)';
    ctx.shadowBlur = 44;
    roundRect(ctx, 72, 742, 452, 266, 32);
    const vCard = ctx.createLinearGradient(72, 742, 524, 1008);
    vCard.addColorStop(0, 'rgba(124, 58, 237, 0.92)');
    vCard.addColorStop(1, 'rgba(76, 29, 149, 0.94)');
    ctx.fillStyle = vCard;
    ctx.fill();
    ctx.strokeStyle = 'rgba(221, 214, 254, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.font = `700 30px ${SANS}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(post.card1Title || 'Problem', 106, 798);
    ctx.font = `400 20px ${SANS}`;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    wrapTextLines(ctx, post.card1Body, 382).slice(0, 6).forEach((l, i) => ctx.fillText(l, 106, 836 + i * 28));

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 44;
    roundRect(ctx, 552, 842, 456, 286, 32);
    ctx.fillStyle = 'rgba(246, 246, 250, 0.96)';
    ctx.fill();
    ctx.restore();

    ctx.font = `700 30px ${SANS}`;
    ctx.fillStyle = '#09090B';
    ctx.fillText(post.card2Title || 'Solution', 586, 898);
    ctx.font = `400 20px ${SANS}`;
    ctx.fillStyle = '#27272A';
    wrapTextLines(ctx, post.card2Body, 386).slice(0, 6).forEach((l, i) => ctx.fillText(l, 586, 936 + i * 28));

    // 4. Bottom-Left Official Cikka App Icon Pill Strip
    ctx.save();
    roundRect(ctx, 72, 1032, 452, 112, 28);
    ctx.fillStyle = 'rgba(20, 20, 28, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawCikkaLogoMark(ctx, 130, 1088, 60);
    ctx.font = `600 28px ${POPPINS}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Cikka Club', 184, 1082);
    ctx.font = `400 18px ${MONO}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('BANK + UP TO 20% · ZERO GIMMICKS', 184, 1112);
    ctx.restore();

    // 5. Dual Floating Titanium iPhones over the real 3D liquid chrome ribbon
    drawPhoneMockup(ctx, {
      cx: 328, cy: 446, w: 264, h: 530, angleDeg: -8.5,
      frameTone: 'titanium-dark', screenBg: runtime.screenBg, screenMode: runtime.screenMode,
      screenImg: runtime.screens[0] || null, screenPanY: runtime.screenPanY, screenZoom: runtime.screenZoom,
      slotNumber: 1, slotLabel: (post.screenLabels && post.screenLabels[0]) || 'Cikka Screen 01',
    });

    drawPhoneMockup(ctx, {
      cx: 742, cy: 538, w: 264, h: 530, angleDeg: 8.5,
      frameTone: 'titanium-dark', screenBg: runtime.screenBg, screenMode: runtime.screenMode,
      screenImg: runtime.screens[1] || null, screenPanY: runtime.screenPanY, screenZoom: runtime.screenZoom,
      slotNumber: 2, slotLabel: (post.screenLabels && post.screenLabels[1]) || 'Cikka Screen 02',
    });

    // Bottom right subtle wordmark
    ctx.font = `500 20px ${MONO}`;
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.textAlign = 'right';
    ctx.fillText('cikka.club', BASE_W - 72, BASE_H - 64);
  }

  // ===========================================================================
  // THEME 4: VEKTORA TITANIUM PEDESTAL 3D (Real Photographed Empty-Screen iPhone on Matte Pedestal!)
  // ===========================================================================
  function renderVektora(ctx, post, runtime) {
    // REAL Cinema-4D photorealistic silver-titanium iPhone resting in brutalist matte-black aluminum dock!
    draw3DBackdrop(ctx, 'cmp-06', {
      shiftY: 165,
      scale: 1.0,
      topFill: '#FDF4F8',
      topScrimStops: [
        [0, 'rgba(253, 240, 247, 0.98)'],
        [0.42, 'rgba(253, 244, 248, 0.94)'],
        [0.64, 'rgba(253, 244, 248, 0.0)'],
      ],
    });

    // Giant Charcoal-to-Slate Gradient Display Typography cleanly above the real photographed iPhone!
    const headLines = String(post.headline || 'CIKKA\nREWARDS').split('\n');
    const txtGrad = ctx.createLinearGradient(86, 80, 600, 280);
    txtGrad.addColorStop(0, '#09090B');
    txtGrad.addColorStop(0.65, '#3F3F46');
    txtGrad.addColorStop(1, '#71717A');
    ctx.fillStyle = txtGrad;
    ctx.font = `800 88px ${DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    headLines.forEach((l, i) => ctx.fillText(l.toUpperCase(), 82, 165 + i * 86));

    // Top-right official Cikka logo badge + metadata
    drawCikkaLogoMark(ctx, 680, 152, 54, 'badge');
    ctx.textAlign = 'left';
    ctx.font = `700 24px ${SANS}`;
    ctx.fillStyle = '#09090B';
    ctx.fillText((post.kicker || 'BANK + UP TO 20%').toUpperCase(), 724, 146);
    ctx.font = `400 20px ${SANS}`;
    ctx.fillStyle = '#52525B';
    wrapTextLines(ctx, post.subline, 290).forEach((l, i) => ctx.fillText(l, 724, 178 + i * 26));

    // Optional uploaded screenshot OR subtle empty guide badge directly on the photographed phone screen
    if (runtime.screens[0]) {
      ctx.save();
      ctx.translate(534, 838);
      ctx.rotate(-0.175);
      roundRect(ctx, -175, -345, 350, 690, 44);
      ctx.clip();
      const img = runtime.screens[0];
      const imgR = img.naturalWidth / img.naturalHeight;
      const sw = 350, sh = 690;
      let dw, dh;
      if (imgR > sw / sh) { dh = sh * runtime.screenZoom; dw = dh * imgR; }
      else { dw = sw * runtime.screenZoom; dh = dw / imgR; }
      ctx.drawImage(img, -dw / 2, -dh / 2 + runtime.screenPanY * (sh * 0.2), dw, dh);
      ctx.restore();
    } else if (runtime.screenMode === 'guide') {
      ctx.save();
      ctx.translate(530, 825);
      ctx.rotate(-0.17);
      ctx.textAlign = 'center';
      ctx.font = `600 15px ${MONO}`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.fillText('EMPTY SCREEN 01', 0, -10);
      ctx.font = `500 16px ${SANS}`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillText((post.screenLabels && post.screenLabels[0]) || 'Drop Cikka UI in Studio', 0, 18);
      ctx.restore();
    }
  }

  // ===========================================================================
  // THEME 5: EXPEDIER KEYNOTE COBALT 3D (Real Apple-Keynote Photographed Empty-Screen iPhone!)
  // ===========================================================================
  function renderExpedier(ctx, post, runtime) {
    // REAL photorealistic upright silver-titanium iPhone rising through frosted acoustic glass rings in royal cobalt!
    draw3DBackdrop(ctx, 'cmp-09', {
      shiftY: 0,
      scale: 1.0,
      topFill: '#001F7A',
    });

    // Top centered real background-less Cikka mark + Poppins wordmark
    const brandText = post.kicker || 'Cikka Club';
    ctx.font = `600 38px ${POPPINS}`;
    const bw = ctx.measureText(brandText).width;
    const totalW = 68 + 18 + bw;
    const startX = (BASE_W - totalW) / 2;
    drawCikkaLogoMark(ctx, startX + 34, 108, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(brandText, startX + 86, 109);

    // Bold Centered 2-Line White Headline cleanly in the deep sapphire sky above the real phone
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `800 72px ${SANS}`;
    ctx.fillStyle = '#FFFFFF';
    const hLines = wrapTextLines(ctx, post.headline, 880);
    hLines.forEach((l, i) => ctx.fillText(l, BASE_W / 2, 242 + i * 82));

    const subStart = 242 + hLines.length * 82 + 10;
    ctx.font = `400 25px ${SANS}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    wrapTextLines(ctx, post.subline, 760).slice(0, 3).forEach((l, i) => ctx.fillText(l, BASE_W / 2, subStart + i * 35));

    // Map user-uploaded screenshot OR clean minimal guide directly inside the REAL photographed iPhone screen!
    const sx = 316, sy = 640, sw = 448, sh = 720;
    if (runtime.screens[0]) {
      ctx.save();
      roundRect(ctx, sx, sy, sw, sh, 52);
      ctx.clip();
      const img = runtime.screens[0];
      const imgR = img.naturalWidth / img.naturalHeight;
      let dw, dh;
      if (imgR > sw / sh) { dh = sh * runtime.screenZoom; dw = dh * imgR; }
      else { dw = sw * runtime.screenZoom; dh = dw / imgR; }
      ctx.drawImage(img, sx + (sw - dw) / 2, sy + (sh - dh) / 2 + runtime.screenPanY * (sh * 0.2), dw, dh);
      // Preserve crisp Dynamic Island over screenshot
      roundRect(ctx, BASE_W / 2 - 70, sy + 20, 140, 36, 18);
      ctx.fillStyle = '#060608';
      ctx.fill();
      ctx.restore();
    } else if (runtime.screenMode === 'guide') {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `600 15px ${MONO}`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.fillText('EMPTY SCREEN 01', BASE_W / 2, 960);
      ctx.font = `500 17px ${SANS}`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.fillText((post.screenLabels && post.screenLabels[0]) || 'Drop Cikka UI in Studio', BASE_W / 2, 992);
      ctx.restore();
    }
  }

  // ===========================================================================
  // THEME 6: PAYNO SCULPTURAL LUXURY 3D EDITORIAL (Museum-Grade 3D + Italic Serif!)
  // ===========================================================================
  function renderPayno(ctx, post, runtime) {
    const payMap = {
      'pay-01': 'per-d7',
      'pay-02': 'per-d5',
      'pay-03': 'per-d3',
      'pay-04': 'per-d1',
      'pay-05': 'cmp-06',
      'pay-06': 'cmp-15',
    };
    const artKey = payMap[post.id] || 'per-d7';
    const isPhoneBg = artKey === 'cmp-06';

    draw3DBackdrop(ctx, artKey, {
      shiftY: isPhoneBg ? 155 : 0,
      topFill: '#FFFFFF',
      topScrimStops: [[0, 'rgba(255,255,255,0.92)'], [0.46, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']],
      bottomScrimStops: [[0, 'rgba(255,255,255,0)'], [1, 'rgba(248,250,252,0.82)']],
      tintOverlay: (c) => {
        // Subtle architectural fluted glass vertical refraction sheen
        const stripes = 14;
        const sw = BASE_W / stripes;
        for (let i = 0; i < stripes; i++) {
          const sx = i * sw;
          const sg = c.createLinearGradient(sx, 0, sx + sw, 0);
          sg.addColorStop(0, 'rgba(255,255,255,0.14)');
          sg.addColorStop(0.5, 'rgba(255,255,255,0)');
          sg.addColorStop(1, 'rgba(15,23,42,0.03)');
          c.fillStyle = sg;
          c.fillRect(sx, 0, sw, BASE_H);
        }
      },
    });

    // Top Editorial Bar
    ctx.font = `500 22px ${SANS}`;
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(post.kicker || 'cikka.club', 62, 68);

    ctx.textAlign = 'right';
    ctx.fillText('Swipe', BASE_W - 112, 68);
    ctx.beginPath();
    ctx.arc(BASE_W - 76, 68, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#09090B';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `600 18px ${SANS}`;
    ctx.fillText('→', BASE_W - 76, 69);

    // Editorial Display Title + Flanking Sans/Serif Metadata
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const pLines = String(post.headline || 'Cikka\nApp').split('\n');
    ctx.font = `600 88px ${SANS}`;
    ctx.fillStyle = '#0F172A';
    pLines.forEach((l, i) => ctx.fillText(l, 60, 215 + i * 92));

    // Right Editorial Spec Callout (explicit right-alignment before each fillText!)
    ctx.textAlign = 'right';
    ctx.font = `500 21px ${MONO}`;
    ctx.fillStyle = '#52525B';
    ctx.fillText((post.sideLeftTop || 'BANK + 20%').toUpperCase(), BASE_W - 60, 178);
    drawEditorialInline(ctx, post.sideLeftBot || 'Zero *Gimmicks*', BASE_W - 60, 216, 28, '#09090B', 'right');

    ctx.textAlign = 'right';
    ctx.font = `500 20px ${SANS}`;
    ctx.fillStyle = '#52525B';
    ctx.fillText(post.sideRightTop || 'Cikka Club', BASE_W - 60, 266);
    drawEditorialInline(ctx, post.sideRightBot || 'Real *Value*', BASE_W - 60, 300, 25, '#09090B', 'right');

    // Bottom Editorial Footer with real Cikka Logo
    drawCikkaLogoMark(ctx, 84, BASE_H - 64, 40, 'direct');
    drawEditorialInline(ctx, post.footerLeft || 'Cikka *Club*', 118, BASE_H - 55, 26, '#09090B', 'left');

    ctx.font = `500 22px ${SANS}`;
    ctx.fillStyle = '#09090B';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(post.footerRight || 'Press like', BASE_W - 98, BASE_H - 62);
    ctx.font = `400 26px ${SANS}`;
    ctx.fillText('♥', BASE_W - 60, BASE_H - 61);
  }

  // ===========================================================================
  // PUBLIC ENTRYPOINT
  // ===========================================================================
  function renderStudioPost(canvas, post, options = {}) {
    const scale = options.scale || 1;
    const W = Math.round(BASE_W * scale);
    const H = Math.round(BASE_H * scale);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(scale, scale);
    ctx.clearRect(0, 0, BASE_W, BASE_H);

    const runtime = {
      screenMode: options.screenMode || 'guide',
      screenBg: options.screenBg || '#F8FAFC',
      screens: options.screens || [],
      screenPanY: options.screenPanY || 0,
      screenZoom: options.screenZoom || 1,
    };

    switch (post.theme) {
      case 'ajopro': renderAjoPro(ctx, post, runtime); break;
      case 'incubonics': renderIncubonics(ctx, post, runtime); break;
      case 'budgeta': renderBudgeta(ctx, post, runtime); break;
      case 'vektora': renderVektora(ctx, post, runtime); break;
      case 'expedier': renderExpedier(ctx, post, runtime); break;
      case 'payno': renderPayno(ctx, post, runtime); break;
      default: renderAjoPro(ctx, post, runtime);
    }
    ctx.restore();
  }

  global.CikkaStudioRenderer = { BASE_W, BASE_H, renderStudioPost };
})(window);

