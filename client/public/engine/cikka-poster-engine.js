'use strict';

/**
 * Cikka Club — Dual Poster Engine (2160x2700 Ultra-HD)
 *   1. Cikka Hype / Company Posts -> Clean Zero-Clutter 3D Cinema-4D Billboards (unchanged!)
 *   2. Spicy Fact Informative Posts -> Plain White Datawrapper/Finshots-Style Colorful Charts
 *      with Realistic Fonts (Inter), Authentic Bank & Brand Vector Logos, Zero Top Header/Footer Clutter.
 */
window.CikkaPosterEngine = (function () {
  const DISPLAY_FONT = '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  const REAL_FONT = '"Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
  const BRAND_FONT = '"Poppins", "Plus Jakarta Sans", "Inter", sans-serif';

  const ART3D_META = {
    'per-d1': { dark: false, shiftY: 20, fill: '#FFFFFF' },
    'per-d3': { dark: false, shiftY: 25, fill: '#F8F9FB' },
    'per-d5': { dark: false, shiftY: 25, fill: '#FFFFFF' },
    'per-d7': { dark: false, shiftY: 25, fill: '#FFFFFF' },
    'cmp-03': { dark: true, shiftY: 95, fill: '#050508' },
    'cmp-06': { dark: false, darkFooter: true, shiftY: 185, fill: '#FDF4F8', compactTop: true },
    'cmp-09': { dark: true, shiftY: 0, fill: '#001F7A', centered: true },
    'cmp-12': { dark: true, shiftY: 30, fill: '#060609' },
    'cmp-15': { dark: false, darkFooter: true, shiftY: 15, fill: '#FFFFFF' },
    'cmp-18': { dark: true, shiftY: 10, fill: '#040406' },
  };

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) line = test;
      else {
        if (line) lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // ===========================================================================
  // REAL OFFICIAL BRAND & BANK LOGOS (OFFICIAL WIKIMEDIA COMMONS SVGs -> PNGs)
  // ===========================================================================
  function drawRealLogo(ctx, key, x, y, maxW, maxH, align = 'left') {
    const img = window.CIKKABRAND_IMGS && window.CIKKABRAND_IMGS['logo_' + key];
    if (!img || !img.naturalWidth || !img.naturalHeight) return 0;
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    let dx = x;
    if (align === 'center') dx = x - dw / 2;
    else if (align === 'right') dx = x - dw;
    const dy = y + (maxH - dh) / 2;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    return dw;
  }

  // ===========================================================================
  // PART 1: REAL DATAWRAPPER / FINSHOTS-STYLE PLAIN WHITE COLORFUL CHARTS
  // (NO top header shit, NO footer shit — pure topic headline + context + real chart!)
  // ===========================================================================
  function drawFactChartPoster(ctx, post, v, W, H) {
    // 100% Plain Clean White Background — Zero AI Gradients, Zero Fake Frames!
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    const padX = 76;
    const maxW = W - padX * 2;
    const chartId = v.chartId || 'fact-market-share';

    // Clean Realistic Topic Header + 1-Line Context Subtitle (No Top Kicker, No Bottom Footer!)
    const drawTitleBlock = (title, subtitle, startY = 104, extraRightLogoFn = null, rightReserve = 160) => {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const titleSize = extraRightLogoFn ? 42 : 48;
      const lineStep = extraRightLogoFn ? 54 : 60;
      ctx.font = `700 ${titleSize}px ${REAL_FONT}`;
      ctx.fillStyle = '#111827';
      const titleW = extraRightLogoFn ? maxW - rightReserve : maxW;
      const tLines = wrapLines(ctx, title, titleW).slice(0, 2);
      let y = startY;
      for (const l of tLines) {
        ctx.fillText(l, padX, y);
        y += lineStep;
      }
      if (extraRightLogoFn) extraRightLogoFn(W - padX, startY - 40);

      if (subtitle) {
        ctx.font = `400 23px ${REAL_FONT}`;
        ctx.fillStyle = '#4B5563';
        const sLines = wrapLines(ctx, subtitle, maxW).slice(0, 2);
        y += 4;
        for (const l of sLines) {
          ctx.fillText(l, padX, y);
          y += 33;
        }
      }
      return y + 36;
    };

    // -------------------------------------------------------------------------
    // FACT CHART 1: NOV 2026 NPCI UPI MARKET SHARE & DEC 31 30% CAP DEADLINE
    // -------------------------------------------------------------------------
    if (chartId === 'fact-market-share') {
      const topY = drawTitleBlock(
        v.headline || '5 days to NPCI’s 30% UPI cap: PhonePe & Google Pay still hold 76.3%',
        v.subline || 'App-wise share of 24.72B UPI transactions in Nov 2026 (NPCI data, released Dec 2026)'
      );

      // 100% Stacked Proportion Bar (Official Brand Colors)
      const segs = [
        { name: 'PhonePe', pct: 44.93, sub: '11.10B txns · ₹14.86L Cr', color: '#5F259F', logoKey: 'phonepe', maxW: 190, maxH: 44 },
        { name: 'Google Pay', pct: 31.41, sub: '7.76B txns · ₹10.26L Cr', color: '#2563EB', logoKey: 'gpay', maxW: 150, maxH: 44 },
        { name: 'Paytm', pct: 7.85, sub: '1.94B txns · ₹2.17L Cr', color: '#00BAF2', logoKey: 'paytm', maxW: 140, maxH: 38 },
        { name: 'Navi', pct: 5.50, sub: '1.36B txns · #4 in India', color: '#10B981', logoKey: 'navi', maxW: 152, maxH: 40 },
        { name: 'Others', pct: 10.31, sub: 'super.money 404M, CRED 143M', color: '#CBD5E1', logoKey: null },
      ];

      // Top 2 Bracket Label
      const barY = topY + 34;
      const barH = 54;
      const top2W = maxW * (76.34 / 100);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, barY - 12);
      ctx.lineTo(padX, barY - 22);
      ctx.lineTo(padX + top2W - 4, barY - 22);
      ctx.lineTo(padX + top2W - 4, barY - 12);
      ctx.stroke();

      ctx.font = `700 19px ${REAL_FONT}`;
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.fillText('Top 2 Duopoly = 76.3% (down from 84.9% two yrs ago)', padX + top2W / 2, barY - 34);

      // Draw stacked ribbon
      let sx = padX;
      ctx.save();
      roundRectPath(ctx, padX, barY, maxW, barH, 10);
      ctx.clip();
      segs.forEach((s) => {
        const sw = maxW * (s.pct / 100);
        ctx.fillStyle = s.color;
        ctx.fillRect(sx, barY, sw, barH);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx + sw - 2, barY, 2, barH);
        if (s.pct >= 7.5) {
          ctx.font = `700 17px ${REAL_FONT}`;
          ctx.fillStyle = s.color === '#CBD5E1' ? '#374151' : '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.fillText(`${Math.round(s.pct)}%`, sx + sw / 2, barY + 34);
        }
        sx += sw;
      });
      ctx.restore();

      // Detailed Horizontal Bars with EXACT REAL OFFICIAL UPI APP LOGOS + 30% NPCI CAP LINE
      const listStartY = barY + barH + 86;
      const rowH = 148;
      const barStartX = padX + 266;
      const barMaxW = W - padX - barStartX - 124;
      const capX = barStartX + (30 / 50) * barMaxW;

      // Red Dashed 30% NPCI Cap Line spanning all 5 rows
      ctx.save();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(capX, listStartY - 16);
      ctx.lineTo(capX, listStartY + 4 * rowH + 74);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Cap Label above 30% line — solid white, frameless, crisp red font
      ctx.font = `700 16px ${REAL_FONT}`;
      const capTxt = '30% NPCI Cap (Dec 31)';
      const capW = ctx.measureText(capTxt).width + 16;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(capX - capW / 2, listStartY - 50, capW, 28);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#DC2626';
      ctx.fillText(capTxt, capX, listStartY - 30);

      segs.forEach((s, idx) => {
        const ry = listStartY + idx * rowH;

        if (idx > 0) {
          ctx.strokeStyle = '#F3F4F6';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(padX, ry - 22); ctx.lineTo(W - padX, ry - 22); ctx.stroke();
        }

        if (s.logoKey) {
          drawRealLogo(ctx, s.logoKey, padX, ry + 4, s.maxW, s.maxH, 'left');
          ctx.textAlign = 'left';
          ctx.font = `500 17px ${REAL_FONT}`;
          ctx.fillStyle = '#6B7280';
          ctx.fillText(s.sub, padX + 2, ry + 72);
        } else {
          ctx.textAlign = 'left';
          ctx.font = `700 24px ${REAL_FONT}`;
          ctx.fillStyle = '#111827';
          ctx.fillText('Others (2.56B)', padX, ry + 34);
          ctx.font = `500 16px ${REAL_FONT}`;
          ctx.fillStyle = '#6B7280';
          ctx.fillText(s.sub, padX, ry + 62);
        }

        // Clean Colored Horizontal Bar (scaled to 50% max)
        const bw = Math.max(36, (s.pct / 50) * barMaxW);
        roundRectPath(ctx, barStartX, ry + 18, bw, 42, 7);
        ctx.fillStyle = s.color;
        ctx.fill();

        // Crisp Value Label Right of Bar
        ctx.textAlign = 'left';
        ctx.font = `700 27px ${REAL_FONT}`;
        ctx.fillStyle = s.pct >= 30 ? '#111827' : '#4B5563';
        ctx.fillText(`${s.pct.toFixed(2)}%`, barStartX + bw + 16, ry + 49);
      });

    // -------------------------------------------------------------------------
    // FACT CHART 2: CREDIT CARDS HIT ₹24L Cr RUN-RATE IN 2026 WHILE DEBIT FADES
    // -------------------------------------------------------------------------
    } else if (chartId === 'fact-cc-vs-dc') {
      const topY = drawTitleBlock(
        v.headline || 'Credit cards hit ₹24L Cr run-rate in 2026 while debit cards fade',
        v.subline || 'Annual credit vs debit card merchant spend in India, 2021 to 2026 run-rate (RBI Payment Systems data)'
      );

      // Simple Inline Color Legend + Official Network Logos
      ctx.fillStyle = '#16A34A';
      roundRectPath(ctx, padX, topY - 8, 22, 22, 5); ctx.fill();
      ctx.font = `600 21px ${REAL_FONT}`;
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'left';
      ctx.fillText('Credit Card Spends (+170%)', padX + 32, topY + 11);

      ctx.fillStyle = '#EF4444';
      roundRectPath(ctx, padX + 356, topY - 8, 22, 22, 5); ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillText('Debit Card Spends (−43%)', padX + 388, topY + 11);

      // Exact Real Official Network Logos Row
      const logoY = topY + 32;
      let lx = padX;
      lx += drawRealLogo(ctx, 'visa', lx, logoY + 6, 92, 26, 'left') + 24;
      lx += drawRealLogo(ctx, 'mastercard', lx, logoY, 64, 38, 'left') + 24;
      lx += drawRealLogo(ctx, 'rupay', lx, logoY + 4, 120, 30, 'left') + 28;
      ctx.fillStyle = '#6B7280';
      ctx.font = `500 18px ${REAL_FONT}`;
      const shiftLbl = 'vs everyday swipes shifting to';
      ctx.fillText(shiftLbl, lx, logoY + 25);
      drawRealLogo(ctx, 'upi', lx + ctx.measureText(shiftLbl).width + 16, logoY + 1, 114, 36, 'left');

      // Clean Plain-White Dual-Line Chart (2021 through 2026E* Run-Rate)
      const pL = padX + 86, pR = W - padX - 24, pT = topY + 130, pB = H - 150;
      const pW = pR - pL, pH = pB - pT;

      [0, 5, 10, 15, 20, 25].forEach((val) => {
        const y = pB - (val / 25) * pH;
        ctx.strokeStyle = val === 0 ? '#111827' : '#E5E7EB';
        ctx.lineWidth = val === 0 ? 2 : 1.2;
        ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(pR, y); ctx.stroke();

        ctx.font = `500 18px ${REAL_FONT}`;
        ctx.fillStyle = '#6B7280';
        ctx.textAlign = 'right';
        ctx.fillText(val === 0 ? '₹0' : `₹${val}L Cr`, pL - 16, y + 6);
      });

      const years = ['2021', '2022', '2023', '2024', '2025', "2026E*"];
      const ccVals = [8.9, 12.6, 16.4, 19.9, 23.2, 24.0];
      const dcVals = [7.4, 7.1, 6.2, 5.3, 4.5, 4.2];
      const lastIdx = years.length - 1;
      const ptX = (i) => pL + (i / lastIdx) * pW;
      const ptY = (val) => pB - (val / 25) * pH;

      years.forEach((yr, i) => {
        ctx.font = i === lastIdx ? `700 20px ${REAL_FONT}` : `600 19px ${REAL_FONT}`;
        ctx.fillStyle = i === lastIdx ? '#111827' : '#374151';
        ctx.textAlign = 'center';
        ctx.fillText(yr, ptX(i), pB + 40);
      });

      // Soft Green Area Under Credit Card Curve
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ptX(0), pB);
      ccVals.forEach((val, i) => ctx.lineTo(ptX(i), ptY(val)));
      ctx.lineTo(ptX(lastIdx), pB);
      ctx.closePath();
      const ag = ctx.createLinearGradient(0, ptY(24.0), 0, pB);
      ag.addColorStop(0, 'rgba(22, 163, 74, 0.14)');
      ag.addColorStop(1, 'rgba(22, 163, 74, 0.01)');
      ctx.fillStyle = ag;
      ctx.fill();
      ctx.restore();

      // Credit Card Bold Green Line + Data Labels
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ccVals.forEach((val, i) => (i === 0 ? ctx.moveTo(ptX(i), ptY(val)) : ctx.lineTo(ptX(i), ptY(val))));
      ctx.stroke();

      ccVals.forEach((val, i) => {
        const x = ptX(i), y = ptY(val);
        ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#16A34A'; ctx.fill();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.stroke();
        ctx.font = i === lastIdx ? `700 24px ${REAL_FONT}` : `600 19px ${REAL_FONT}`;
        ctx.fillStyle = '#15803D';
        if (i === 0) {
          ctx.textAlign = 'left';
          ctx.fillText(`₹${val}L`, x + 20, y + 18);
        } else if (i === lastIdx) {
          ctx.textAlign = 'right';
          ctx.fillText('₹24L+ Cr*', x + 10, y - 22);
        } else if (i === lastIdx - 1) {
          ctx.textAlign = 'right';
          ctx.fillText(`₹${val}L`, x - 6, y - 20);
        } else {
          ctx.textAlign = 'right';
          ctx.fillText(`₹${val}L`, x + 10, y - 22);
        }
      });

      // Debit Card Bold Red Line + Data Labels
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 5;
      ctx.beginPath();
      dcVals.forEach((val, i) => (i === 0 ? ctx.moveTo(ptX(i), ptY(val)) : ctx.lineTo(ptX(i), ptY(val))));
      ctx.stroke();

      dcVals.forEach((val, i) => {
        const x = ptX(i), y = ptY(val);
        ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444'; ctx.fill();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.stroke();
        ctx.font = i === lastIdx ? `700 23px ${REAL_FONT}` : `600 18px ${REAL_FONT}`;
        ctx.fillStyle = '#DC2626';
        ctx.textAlign = i === 0 ? 'left' : (i === lastIdx ? 'right' : 'center');
        const tx = i === 0 ? x + 12 : (i === lastIdx ? x + 10 : x);
        ctx.fillText(i === lastIdx ? `~₹${val}L Cr` : `₹${val}L`, tx, y + 36);
      });

      // Direct In-Chart Callout Pill on 2026 Divergence
      roundRectPath(ctx, pR - 372, ptY(14.8), 360, 78, 10);
      ctx.fillStyle = '#F0FDF4';
      ctx.fill();
      ctx.strokeStyle = '#BBF7D0';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = `700 20px ${REAL_FONT}`;
      ctx.fillStyle = '#166534';
      ctx.fillText('63% online · ₹2.45L Cr peak mo', pR - 352, ptY(14.8) + 33);
      ctx.font = `500 15.5px ${REAL_FONT}`;
      ctx.fillStyle = '#15803D';
      ctx.fillText('*H1 2026 ₹11.97L Cr × 2 · 12.67 Cr cards', pR - 352, ptY(14.8) + 60);

    // -------------------------------------------------------------------------
    // FACT CHART 3: SBI CARD Q2 FY27 (+75% PAT ON +3% REVENUE + 45/33/22 MIX)
    // -------------------------------------------------------------------------
    } else if (chartId === 'fact-sbi-revenue') {
      const topY = drawTitleBlock(
        v.headline || 'SBI Card PAT jumped 75% YoY in Q2 FY27 on 3% revenue growth',
        v.subline || 'Q2 FY27 receivable mix (₹58,376 Cr) & earnings breakdown (SBI Card Q2 FY27 filings)',
        104,
        (rx, ry) => drawRealLogo(ctx, 'sbi', rx, ry + 8, 220, 48, 'right'),
        244
      );

      // Vibrant Real Donut Chart (Q2 FY27 Receivable Composition Mix)
      const cx = W / 2;
      const cy = topY + 232;
      const outerR = 216;
      const innerR = 128;

      const slices = [
        { label: 'Transactors', pct: 45, color: '#10B981' },
        { label: 'EMI Book', pct: 33, color: '#2563EB' },
        { label: 'Revolvers', pct: 22, color: '#F59E0B' },
      ];

      let startAng = -Math.PI / 2;
      slices.forEach((sl) => {
        const sweep = (sl.pct / 100) * Math.PI * 2;
        const midAng = startAng + sweep / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, startAng, startAng + sweep);
        ctx.arc(cx, cy, innerR, startAng + sweep, startAng, true);
        ctx.closePath();
        ctx.fillStyle = sl.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.stroke();

        const rText = (outerR + innerR) / 2;
        ctx.font = `700 27px ${REAL_FONT}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${sl.pct}%`, cx + Math.cos(midAng) * rText, cy + Math.sin(midAng) * rText);
        startAng += sweep;
      });

      // Center Donut Readout
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `700 40px ${REAL_FONT}`;
      ctx.fillStyle = '#111827';
      ctx.fillText('₹58,376 Cr', cx, cy + 2);
      ctx.font = `500 18px ${REAL_FONT}`;
      ctx.fillStyle = '#6B7280';
      ctx.fillText('Q2 FY27 Receivables', cx, cy + 32);
      ctx.font = `600 17px ${REAL_FONT}`;
      ctx.fillStyle = '#2563EB';
      ctx.fillText('55% Interest-Earning', cx, cy + 59);

      // Clean Centered Inline Donut Key
      const keyY = cy + outerR + 40;
      const keyItems = [
        { t: 'Transactors (45%)', c: '#10B981' },
        { t: 'EMI Book (33%)', c: '#2563EB' },
        { t: 'Revolvers (22%)', c: '#F59E0B' },
      ];
      ctx.font = `600 18px ${REAL_FONT}`;
      let totalKW = 0;
      keyItems.forEach((k, i) => { totalKW += 24 + ctx.measureText(k.t).width + (i < 2 ? 32 : 0); });
      let kx = (W - totalKW) / 2;
      keyItems.forEach((k) => {
        roundRectPath(ctx, kx, keyY - 14, 16, 16, 4);
        ctx.fillStyle = k.c; ctx.fill();
        ctx.textAlign = 'left'; ctx.fillStyle = '#374151';
        ctx.fillText(k.t, kx + 24, keyY);
        kx += 24 + ctx.measureText(k.t).width + 32;
      });

      // Clean 3-Row Q2 FY27 P&L Breakdown Below Donut
      const pnlRows = [
        {
          label: 'Total Income (Q2 FY27)',
          val: '₹5,302 Cr  (+3% YoY)',
          note: 'Interest ₹2,511 Cr (+1%) + Fees & Other ₹2,630 Cr (+6%)',
          color: '#2563EB',
        },
        {
          label: 'Impairment / Bad Debt Losses',
          val: '₹819 Cr  (−37% YoY)',
          note: 'Dropped from ₹1,293 Cr; Gross NPA fell 2.85% to 1.90%',
          color: '#F59E0B',
        },
        {
          label: 'Profit After Tax (PAT)',
          val: '₹778 Cr  (+75% YoY)',
          note: 'Surged from ₹445 Cr; Return on Equity jumped 12.1% to 18.4%',
          color: '#10B981',
        },
      ];

      const legStartY = keyY + 52;
      pnlRows.forEach((row, idx) => {
        const ry = legStartY + idx * 120;
        if (idx > 0) {
          ctx.strokeStyle = '#F3F4F6';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(padX, ry - 20); ctx.lineTo(W - padX, ry - 20); ctx.stroke();
        }
        roundRectPath(ctx, padX, ry + 6, 22, 22, 6);
        ctx.fillStyle = row.color;
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.font = `700 23px ${REAL_FONT}`;
        ctx.fillStyle = '#111827';
        ctx.fillText(row.label, padX + 36, ry + 25);

        ctx.textAlign = 'right';
        ctx.font = `700 25px ${REAL_FONT}`;
        ctx.fillStyle = row.color;
        ctx.fillText(row.val, W - padX, ry + 25);

        ctx.textAlign = 'left';
        ctx.font = `400 18px ${REAL_FONT}`;
        ctx.fillStyle = '#4B5563';
        ctx.fillText(row.note, padX + 36, ry + 56);
      });

    // -------------------------------------------------------------------------
    // FACT CHART 4: WHAT A ₹60,000 "NO-COST EMI" ACTUALLY COSTS YOU
    // -------------------------------------------------------------------------
    } else if (chartId === 'fact-nocost-emi') {
      const topY = drawTitleBlock(
        v.headline || 'What a ₹60,000 “No-Cost EMI” actually costs you',
        v.subline || 'Real out-of-pocket breakdown on a 6-month credit card EMI at ~15% p.a. (RBI rules)'
      );

      // Real Official Checkout, Bank & RBI Logos Strip
      let lx = padX;
      const ly = topY - 16;
      lx += drawRealLogo(ctx, 'amazon', lx, ly + 8, 108, 30, 'left') + 24;
      lx += drawRealLogo(ctx, 'flipkart', lx, ly + 5, 134, 34, 'left') + 22;
      // Clean thin vertical divider
      ctx.strokeStyle = '#E5E7EB'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(lx, ly + 6); ctx.lineTo(lx, ly + 40); ctx.stroke();
      lx += 22;
      lx += drawRealLogo(ctx, 'hdfc', lx, ly + 9, 152, 26, 'left') + 22;
      lx += drawRealLogo(ctx, 'icici', lx, ly + 8, 146, 28, 'left') + 22;
      ctx.beginPath(); ctx.moveTo(lx, ly + 6); ctx.lineTo(lx, ly + 40); ctx.stroke();
      lx += 22;
      drawRealLogo(ctx, 'rbi', lx, ly - 2, 48, 48, 'left');

      // Real Clean Step-by-Step Cost Breakdown Horizontal Chart
      const rows = [
        { title: 'Product Sticker Price', sub: 'Base checkout value', val: '₹60,000', barPct: 100, color: '#3B82F6', tag: 'Principal' },
        { title: 'Merchant Upfront Discount', sub: 'Covers base interest only', val: '− ₹2,700', barPct: 48, color: '#10B981', tag: 'Subvention' },
        { title: 'Bank Interest (~15% p.a.)', sub: 'Billed monthly across 6 EMIs', val: '+ ₹2,700', barPct: 48, color: '#F59E0B', tag: 'Cancels out' },
        { title: '18% GST on Bank Interest', sub: 'Discount NEVER covers GST', val: '+ ₹486', barPct: 30, color: '#EF4444', tag: 'You pay extra', extra: true },
        { title: 'Processing Fee + 18% GST', sub: 'Typical ₹299 fee + ₹54 GST', val: '+ ₹353', barPct: 24, color: '#DC2626', tag: 'You pay extra', extra: true },
      ];

      const startY = topY + 66;
      const rowH = 148;
      const trackX = padX + 354;
      const trackW = W - padX - trackX - 180;

      rows.forEach((r, idx) => {
        const ry = startY + idx * rowH;
        if (idx > 0) {
          ctx.strokeStyle = '#F3F4F6';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(padX, ry - 20); ctx.lineTo(W - padX, ry - 20); ctx.stroke();
        }
        if (r.extra) {
          roundRectPath(ctx, padX - 16, ry - 10, maxW + 32, rowH - 22, 12);
          ctx.fillStyle = '#FEF2F2';
          ctx.fill();
        }

        ctx.textAlign = 'left';
        ctx.font = `700 23px ${REAL_FONT}`;
        ctx.fillStyle = r.extra ? '#991B1B' : '#111827';
        ctx.fillText(r.title, padX, ry + 34);

        ctx.font = `400 18px ${REAL_FONT}`;
        ctx.fillStyle = r.extra ? '#B91C1C' : '#6B7280';
        ctx.fillText(r.sub, padX, ry + 64);

        // Bar
        const bw = (r.barPct / 100) * trackW;
        roundRectPath(ctx, trackX, ry + 24, bw, 36, 7);
        ctx.fillStyle = r.color;
        ctx.fill();

        // Value Right
        ctx.textAlign = 'right';
        ctx.font = `700 27px ${REAL_FONT}`;
        ctx.fillStyle = r.extra ? '#DC2626' : '#111827';
        ctx.fillText(r.val, W - padX, ry + 42);
        ctx.font = `600 15px ${REAL_FONT}`;
        ctx.fillStyle = r.color;
        ctx.fillText(r.tag, W - padX, ry + 68);
      });

      // Clean Plain Summary Callout Box at Bottom (Zero Dark AI Banner!)
      const sumY = startY + rows.length * rowH + 18;
      roundRectPath(ctx, padX, sumY, maxW, 136, 14);
      ctx.fillStyle = '#F9FAFB';
      ctx.fill();
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `700 28px ${REAL_FONT}`;
      ctx.fillStyle = '#111827';
      ctx.fillText('Actual Total Paid: ₹60,839+', padX + 30, sumY + 52);

      ctx.font = `400 20px ${REAL_FONT}`;
      ctx.fillStyle = '#4B5563';
      ctx.fillText('Plus ₹0 card reward points earned & full ₹60,000 credit limit blocked on Day 1.', padX + 30, sumY + 94);

    // -------------------------------------------------------------------------
    // FACT CHART 5: RUPAY ~38% VOLUME VS ~16% VALUE + LATE 2026 TICKET SIZES
    // -------------------------------------------------------------------------
    } else if (chartId === 'fact-rupay-upi') {
      const topY = drawTitleBlock(
        v.headline || 'RuPay owns ~38% of credit swipes, but only ~16% of value',
        v.subline || 'Why sub-₹900 ticket sizes separate RuPay-on-UPI from Visa & Mastercard checkouts (Late 2026)'
      );

      // Section 1: 100% Stacked Horizontal Comparison (Official Network Logos)
      let lx = padX;
      lx += drawRealLogo(ctx, 'rupay', lx, topY - 10, 128, 32, 'left') + 24;
      ctx.font = `600 19px ${REAL_FONT}`; ctx.fillStyle = '#9CA3AF'; ctx.textAlign = 'left';
      ctx.fillText('vs', lx, topY + 13); lx += 38;
      lx += drawRealLogo(ctx, 'visa', lx, topY - 8, 92, 28, 'left') + 22;
      drawRealLogo(ctx, 'mastercard', lx, topY - 14, 62, 40, 'left');

      const sY = topY + 62;
      const stackRows = [
        { label: 'Share of Credit Card Transactions (Volume)', rupay: 38, other: 62 },
        { label: 'Share of Credit Card Spend Value (₹)', rupay: 16, other: 84 },
      ];

      stackRows.forEach((sr, i) => {
        const y = sY + i * 134;
        ctx.textAlign = 'left';
        ctx.font = `600 22px ${REAL_FONT}`;
        ctx.fillStyle = '#111827';
        ctx.fillText(sr.label, padX, y);

        const by = y + 18, bh = 58;
        const rw = maxW * (sr.rupay / 100);
        ctx.save();
        roundRectPath(ctx, padX, by, maxW, bh, 10);
        ctx.clip();
        ctx.fillStyle = '#F97316';
        ctx.fillRect(padX, by, rw, bh);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(padX + rw - 2, by, 3, bh);
        ctx.fillStyle = '#2563EB';
        ctx.fillRect(padX + rw + 1, by, maxW - rw, bh);
        ctx.restore();

        ctx.font = `700 22px ${REAL_FONT}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(`~${sr.rupay}%`, padX + rw / 2, by + 37);
        ctx.fillText(`Visa / Mastercard  ~${sr.other}%`, padX + rw + (maxW - rw) / 2, by + 37);
      });

      // Divider
      const divY = sY + 286;
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padX, divY); ctx.lineTo(W - padX, divY); ctx.stroke();

      // Section 2: Average Ticket Size Colorful Vertical Bar Chart
      ctx.textAlign = 'left';
      ctx.font = `700 28px ${REAL_FONT}`;
      ctx.fillStyle = '#111827';
      ctx.fillText('The reason: Average ticket size per transaction', padX, divY + 54);

      const pL = padX + 86, pR = W - padX, pT = divY + 126, pB = H - 150;
      const pW = pR - pL, pH = pB - pT;

      [0, 2000, 4000, 6000, 8000].forEach((val) => {
        const y = pB - (val / 8000) * pH;
        ctx.strokeStyle = val === 2000 ? '#F97316' : (val === 0 ? '#111827' : '#E5E7EB');
        ctx.lineWidth = val === 0 ? 2 : 1.2;
        if (val === 2000) ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(pR, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = `500 17px ${REAL_FONT}`;
        ctx.fillStyle = val === 2000 ? '#EA580C' : '#6B7280';
        ctx.textAlign = 'right';
        ctx.fillText(`₹${val.toLocaleString('en-IN')}`, pL - 14, y + 6);
      });

      const y2000 = pB - (2000 / 8000) * pH;

      const tBars = [
        { name: 'RuPay Credit\non UPI', val: 880, disp: '<₹900', color: '#F97316', logo: 'rupay' },
        { name: 'Regular UPI\n(Nov 2026)', val: 1259, disp: '₹1,259', color: '#16A34A', logo: 'upi' },
        { name: 'Non-UPI Credit\nCheckout', val: 7000, disp: '₹7,000+', color: '#2563EB', logo: 'visamc' },
      ];
      const slot = pW / tBars.length;
      const bw = 152;
      tBars.forEach((b, i) => {
        const bx = pL + i * slot + (slot - bw) / 2;
        const bh = Math.max(24, (b.val / 8000) * pH);
        const by = pB - bh;
        roundRectPath(ctx, bx, by, bw, bh, 9);
        ctx.fillStyle = b.color;
        ctx.fill();

        ctx.font = `700 28px ${REAL_FONT}`;
        const tw = ctx.measureText(b.disp).width;
        const valY = by - 14;
        roundRectPath(ctx, bx + bw / 2 - tw / 2 - 8, valY - 25, tw + 16, 31, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.fillStyle = b.color;
        ctx.fillText(b.disp, bx + bw / 2, valY);

        ctx.font = `600 19px ${REAL_FONT}`;
        ctx.fillStyle = '#111827';
        b.name.split('\n').forEach((ln, li) => ctx.fillText(ln, bx + bw / 2, pB + 34 + li * 25));

        if (b.logo === 'rupay') {
          drawRealLogo(ctx, 'rupay', bx + bw / 2, pB + 74, 110, 28, 'center');
        } else if (b.logo === 'upi') {
          drawRealLogo(ctx, 'upi', bx + bw / 2, pB + 72, 102, 34, 'center');
        } else {
          drawRealLogo(ctx, 'visa', bx + bw / 2 - 42, pB + 76, 74, 24, 'center');
          drawRealLogo(ctx, 'mastercard', bx + bw / 2 + 40, pB + 70, 52, 34, 'center');
        }
      });

      // Zero-MDR Cap annotation placed cleanly in open left space above the dashed line
      ctx.font = `600 16px ${REAL_FONT}`;
      const capLbl = '₹2,000 Zero-MDR UPI Threshold';
      const capW = ctx.measureText(capLbl).width;
      roundRectPath(ctx, pL + 10, y2000 - 34, capW + 20, 26, 6);
      ctx.fillStyle = '#FFF7ED';
      ctx.fill();
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#C2410C';
      ctx.fillText(capLbl, pL + 20, y2000 - 16);

    // -------------------------------------------------------------------------
    // FACT CHART 6: UPI NOV 2026 RECORD 824M TXNS/DAY AS TICKET FELL TO ₹1,259
    // -------------------------------------------------------------------------
    } else {
      const topY = drawTitleBlock(
        v.headline || 'UPI hit 824M txns/day in Nov 2026 as ticket fell to ₹1,259',
        v.subline || 'Annual UPI value (FY22 to FY26 & Nov 2026 run-rate*) vs average ticket size (NPCI / RBI)',
        104,
        (rx, ry) => drawRealLogo(ctx, 'upi', rx, ry + 6, 158, 56, 'right'),
        180
      );

      // Clean 2-Item Inline Legend + Nov 2026 Callout Note
      ctx.fillStyle = '#2563EB';
      roundRectPath(ctx, padX, topY - 8, 22, 22, 5); ctx.fill();
      ctx.font = `600 20px ${REAL_FONT}`;
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'left';
      ctx.fillText('Annual UPI Value (₹ Lakh Cr)', padX + 32, topY + 11);

      ctx.beginPath(); ctx.arc(padX + 372, topY + 3, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#F97316'; ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillText('Average Ticket Size (₹)', padX + 392, topY + 11);

      ctx.font = `500 16px ${REAL_FONT}`;
      ctx.fillStyle = '#6B7280';
      ctx.fillText('*Nov 2026: ₹31.13L Cr (24.72B txns · 824M/day · 763 banks) annualized', padX, topY + 46);

      // Real Dual-Axis Combo Chart (Bars = Value, Orange Line = Falling Ticket Size)
      const pL = padX + 86, pR = W - padX - 82, pT = topY + 106, pB = H - 140;
      const pW = pR - pL, pH = pB - pT;

      // Left Y-Axis Gridlines (₹0 to ₹420L Cr)
      [0, 100, 200, 300, 400].forEach((val) => {
        const y = pB - (val / 420) * pH;
        ctx.strokeStyle = val === 0 ? '#111827' : '#E5E7EB';
        ctx.lineWidth = val === 0 ? 2 : 1.2;
        ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(pR, y); ctx.stroke();

        ctx.font = `500 17px ${REAL_FONT}`;
        ctx.fillStyle = '#2563EB';
        ctx.textAlign = 'right';
        ctx.fillText(val === 0 ? '₹0' : `₹${val}L`, pL - 14, y + 6);
      });

      // Right Y-Axis Ticks (Ticket Size ₹1,200 to ₹2,000)
      [1200, 1400, 1600, 1800, 2000].forEach((ts) => {
        const y = pB - ((ts - 1100) / 1000) * pH;
        ctx.font = `600 16px ${REAL_FONT}`;
        ctx.fillStyle = '#EA580C';
        ctx.textAlign = 'left';
        ctx.fillText(`₹${ts.toLocaleString('en-IN')}`, pR + 14, y + 5);
      });

      const fys = ['FY22', 'FY23', 'FY24', 'FY25', 'FY26', "Nov '26*"];
      const vals = [84, 139, 200, 261, 314, 374];
      const tickets = [1831, 1662, 1525, 1404, 1301, 1259];
      const slot = pW / fys.length;
      const bw = 82;
      const centerOf = (i) => pL + i * slot + slot / 2;

      // Vibrant Blue Vertical Bars
      vals.forEach((val, i) => {
        const cx = centerOf(i);
        const bh = (val / 420) * pH;
        const by = pB - bh;
        const bgBar = ctx.createLinearGradient(0, by, 0, pB);
        if (i === fys.length - 1) {
          bgBar.addColorStop(0, '#4F46E5');
          bgBar.addColorStop(1, '#1D4ED8');
        } else {
          bgBar.addColorStop(0, '#3B82F6');
          bgBar.addColorStop(1, '#1D4ED8');
        }
        roundRectPath(ctx, cx - bw / 2, by, bw, bh, 8);
        ctx.fillStyle = bgBar;
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.font = i === fys.length - 1 ? `700 20px ${REAL_FONT}` : `700 19px ${REAL_FONT}`;
        ctx.fillStyle = i === fys.length - 1 ? '#3730A3' : '#1D4ED8';
        ctx.fillText(i === fys.length - 1 ? `₹${val}L*` : `₹${val}L`, cx, by - 14);

        ctx.font = i === fys.length - 1 ? `700 18px ${REAL_FONT}` : `600 18px ${REAL_FONT}`;
        ctx.fillStyle = i === fys.length - 1 ? '#111827' : '#374151';
        ctx.fillText(fys[i], cx, pB + 40);
      });

      // Vivid Orange Overlaid Falling Ticket Size Line
      const ty = (ts) => pB - ((ts - 1100) / 1000) * pH;
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      tickets.forEach((ts, i) => (i === 0 ? ctx.moveTo(centerOf(i), ty(ts)) : ctx.lineTo(centerOf(i), ty(ts))));
      ctx.stroke();

      tickets.forEach((ts, i) => {
        const x = centerOf(i), y = ty(ts);
        ctx.beginPath(); ctx.arc(x, y, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#F97316'; ctx.fill();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.stroke();

        const lbl = `₹${ts.toLocaleString('en-IN')}`;
        ctx.font = `700 18px ${REAL_FONT}`;
        const lw = ctx.measureText(lbl).width + 16;
        const ly = i >= 3 ? y + 18 : y - 40;
        roundRectPath(ctx, x - lw / 2, ly, lw, 28, 6);
        ctx.fillStyle = '#FFF7ED';
        ctx.fill();
        ctx.strokeStyle = '#FDBA74';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#C2410C';
        ctx.fillText(lbl, x, ly + 20);
      });
    }
  }

  // ===========================================================================
  // PART 2: EXISTING CLEAN 3D CINEMA-4D BILLBOARD POSTERS (CIKKACLUB HYPE!)
  // ===========================================================================
  function drawBillboardPoster(ctx, post, v, W, H) {
    const artKey = v.art3d !== undefined ? v.art3d : (ART3D_META[post.id] ? post.id : '');
    const artImgs = window.CIKKASTUDIO_3D_IMGS || {};
    const artImg = artKey && artImgs[artKey] && artImgs[artKey].complete ? artImgs[artKey] : null;
    const meta = ART3D_META[artKey] || { dark: false, shiftY: 0, fill: '#FFFFFF' };
    const isDark = Boolean(artImg && meta.dark);

    if (artImg) {
      ctx.fillStyle = meta.fill;
      ctx.fillRect(0, 0, W, H);
      const imgR = artImg.naturalWidth / artImg.naturalHeight;
      const boxR = W / H;
      let dw, dh;
      if (imgR > boxR) { dh = H; dw = dh * imgR; }
      else { dw = W; dh = dw / imgR; }
      ctx.drawImage(artImg, (W - dw) / 2, (H - dh) / 2 + meta.shiftY, dw, dh);

      const topScrim = ctx.createLinearGradient(0, 0, 0, H * (meta.compactTop ? 0.42 : 0.54));
      if (artKey === 'cmp-09') {
        topScrim.addColorStop(0, 'rgba(0, 22, 96, 0.92)');
        topScrim.addColorStop(0.62, 'rgba(5, 52, 184, 0.42)');
        topScrim.addColorStop(1, 'rgba(8, 74, 224, 0)');
      } else if (isDark) {
        topScrim.addColorStop(0, 'rgba(5, 5, 9, 0.96)');
        topScrim.addColorStop(0.55, 'rgba(13, 8, 28, 0.72)');
        topScrim.addColorStop(1, 'rgba(5, 5, 9, 0)');
      } else {
        topScrim.addColorStop(0, meta.compactTop ? 'rgba(253, 244, 248, 0.99)' : 'rgba(255, 255, 255, 0.98)');
        topScrim.addColorStop(0.62, meta.compactTop ? 'rgba(253, 244, 248, 0.78)' : 'rgba(247, 248, 252, 0.64)');
        topScrim.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, W, H * (meta.compactTop ? 0.42 : 0.54));

      const aura = ctx.createRadialGradient(W * 0.88, H * 0.08, 20, W * 0.88, H * 0.08, 560);
      if (isDark && artKey !== 'cmp-09') {
        aura.addColorStop(0, 'rgba(139, 92, 246, 0.24)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else if (!isDark) {
        aura.addColorStop(0, 'rgba(167, 139, 250, 0.14)');
        aura.addColorStop(0.5, 'rgba(226, 232, 240, 0.18)');
        aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H * 0.6);
    } else {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.5, '#F3F4F8');
      bg.addColorStop(1, '#E2E6EF');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    const isCentered = Boolean(artImg && meta.centered);
    const padX = 82;
    const maxTextW = W - padX * 2;
    const metricText = v.metric || '';
    let metricSize = meta.compactTop ? 74 : 112;
    ctx.textAlign = isCentered ? 'center' : 'left';
    ctx.textBaseline = 'alphabetic';
    while (metricSize > 56) {
      ctx.font = `800 ${metricSize}px ${DISPLAY_FONT}`;
      if (ctx.measureText(metricText).width <= maxTextW) break;
      metricSize -= 6;
    }

    const metricY = meta.compactTop ? 168 : (isCentered ? 236 : 210);
    if (metricText) {
      const mGrad = ctx.createLinearGradient(padX, metricY - metricSize, padX + 540, metricY + 20);
      if (isDark) {
        mGrad.addColorStop(0, '#FFFFFF');
        mGrad.addColorStop(0.7, '#E4E4E7');
        mGrad.addColorStop(1, '#A1A1AA');
      } else {
        mGrad.addColorStop(0, '#09090B');
        mGrad.addColorStop(0.75, '#27272A');
        mGrad.addColorStop(1, '#52525B');
      }
      ctx.fillStyle = mGrad;
      ctx.fillText(metricText, isCentered ? W / 2 : padX, metricY);
    }

    ctx.font = `600 ${meta.compactTop ? 38 : 44}px ${DISPLAY_FONT}`;
    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.94)' : '#18181B';
    const headLines = wrapLines(ctx, v.headline || '', maxTextW).slice(0, 2);
    let cursorY = metricY + (meta.compactTop ? 56 : 72);
    for (const line of headLines) {
      ctx.fillText(line, isCentered ? W / 2 : padX, cursorY);
      cursorY += meta.compactTop ? 48 : 56;
    }

    if (v.subline && !meta.compactTop) {
      ctx.font = `400 24px ${DISPLAY_FONT}`;
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.72)' : '#52525B';
      const subLines = wrapLines(ctx, v.subline, maxTextW - 30).slice(0, 2);
      cursorY += 8;
      for (const line of subLines) {
        ctx.fillText(line, isCentered ? W / 2 : padX, cursorY);
        cursorY += 35;
      }
    }

    if (post.account === 'company' && v.footer) {
      const cikkaMark =
        (window.CIKKABRAND_IMGS && window.CIKKABRAND_IMGS.cikkaMark) ||
        (window.CIKKABRAND_IMGS && window.CIKKABRAND_IMGS.cikka);
      const isFooterDark = isDark || Boolean(artImg && meta.darkFooter);
      const brandLabel = v.footer === 'cikka.club' ? 'Cikka Club' : v.footer;
      const markH = isCentered ? 50 : 58;
      const markW =
        cikkaMark && cikkaMark.complete && cikkaMark.naturalWidth > 0
          ? Math.round(markH * (cikkaMark.naturalWidth / cikkaMark.naturalHeight))
          : 0;

      ctx.save();
      ctx.font = `600 ${isCentered ? 32 : 34}px ${BRAND_FONT}`;
      const labelW = ctx.measureText(brandLabel).width;
      const gap = markW ? 18 : 0;
      const totalW = markW + gap + labelW;
      const centerY = isCentered ? 92 : H - 72;
      const startX = isCentered ? (W - totalW) / 2 : padX;

      if (markW > 0) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (isFooterDark) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
          ctx.shadowBlur = 12;
        }
        ctx.drawImage(cikkaMark, startX, centerY - markH / 2, markW, markH);
        ctx.restore();
      }

      ctx.fillStyle = isFooterDark ? 'rgba(255, 255, 255, 0.96)' : '#18181B';
      if (isFooterDark) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 10;
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(brandLabel, startX + markW + gap, centerY + 1);
      ctx.restore();
    }
  }

  function drawPoster(canvas, post) {
    const v = post.visual || {
      art3d: post.account === 'company' ? 'cmp-03' : 'per-d1',
      aspect: '4:5',
      kicker: '',
      metric: '+20% Yield',
      headline: post.theme || 'Credit Card Rewards',
      subline: '',
      footer: post.account === 'company' ? 'Cikka Club' : '',
    };

    const W = 1080;
    const H = v.aspect === '1:1' ? 1080 : 1350;
    const HD_SCALE = 2;
    if (canvas.width !== W * HD_SCALE || canvas.height !== H * HD_SCALE) {
      canvas.width = W * HD_SCALE;
      canvas.height = H * HD_SCALE;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(HD_SCALE, HD_SCALE);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (v.posterType === 'fact-chart' || v.chartId) {
      drawFactChartPoster(ctx, post, v, W, H);
    } else {
      drawBillboardPoster(ctx, post, v, W, H);
    }

    ctx.restore();
  }

  return { drawPoster };
})();

