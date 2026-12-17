let engine, offlineAssets;
function initializeOffline() {
  if (!offlineAssets)
    offlineAssets = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'offline.js';
      script.onload = resolve;
      script.onerror = () => {
        offlineAssets = null;
        reject(Error('OCR'));
      };
      document.head.appendChild(script);
    });
  return offlineAssets;
}
async function readText(canvas) {
  await initializeOffline();
  const base = new URL('.', location.href).href;
  engine ??= Tesseract.createWorker('pol', 1, {
    workerPath: workerURL,
    workerBlobURL: false,
    corePath: base + 'tesseract-core-lstm.js',
    langPath: base,
    gzip: false,
    cacheMethod: 'none',
    errorHandler: (e) => console.error(e),
  });
  let w = await engine;
  await w.setParameters({ tessedit_pageseg_mode: '6' });
  return (await w.recognize(canvas)).data.text;
}
function canvasOf(img, scale = 1) {
  const c = document.createElement('canvas');
  c.width = img.width * scale;
  c.height = img.height * scale;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function paper(i) {
  let c = canvasOf(i, Math.min(1, 2050 / Math.max(i.width, i.height))),
    { width: w, height: h } = c;
  let d = c.getContext('2d').getImageData(0, 0, w, h).data;
  let xs = new Uint32Array(w),
    ys = new Uint32Array(h);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      let j = (y * w + x) * 4;
      if (d[j + 1] > 105 && Math.abs(d[j] - d[j + 2]) < 84) {
        xs[x]++;
        ys[y]++;
      }
    }
  function span(arr) {
    const cut = Math.max(...arr) * 0.42,
      a = arr.findIndex((v) => v > cut),
      b = arr.findLastIndex((v) => v > cut);
    return b - a < arr.length * 0.23 ? [0, arr.length] : [Math.max(0, a - 9), Math.min(arr.length, b + 10)];
  }
  let [x, r] = span(xs),
    [y, b] = span(ys),
    o = document.createElement('canvas');
  o.width = Math.min(1900, (r - x) * 2.3);
  o.height = Math.min(3000, ((b - y) * o.width) / (r - x) / 1.32);
  let ctx = o.getContext('2d');
  ctx.filter = 'grayscale(1) contrast(155%)';
  ctx.drawImage(c, x, y, r - x, b - y, 0, 0, o.width, o.height);
  return o;
}
function dash(i) {
  const c = canvasOf(i, Math.min(1, 2100 / Math.max(i.width, i.height))),
    { width: w, height: h } = c;
  const d = c.getContext('2d').getImageData(0, 0, w, h).data;
  for (const limit of [171, 146, 198, 120]) {
    let mask = new Uint8Array(w * h),
      queue = new Int32Array(w * h),
      parts = [];
    for (let k = 0; k < mask.length; k++)
      mask[k] = d[4 * k] > 211 && d[4 * k + 1] > limit && d[4 * k + 2] < 150 ? 1 : 0;
    for (let k = 0; k < mask.length; k++) {
      if (mask[k] !== 1) continue;
      let a = w,
        b = 0,
        t = h,
        z = 0,
        n = 1;
      queue[0] = k;
      mask[k] = 2;
      for (let j = 0; j < n; j++) {
        const p = queue[j],
          x = p % w,
          y = Math.floor(p / w);
        a = Math.min(a, x);
        b = Math.max(b, x);
        t = Math.min(t, y);
        z = Math.max(z, y);
        for (const l of [p - 1, p + 1, p - w, p + w])
          if (mask[l] === 1) {
            queue[n++] = l;
            mask[l] = 2;
          }
      }
      let H = z - t + 1,
        W = b - a + 1;
      if (H >= 10 && H < h * 0.2 && W <= H * 1.12 && n >= H * 1.3) parts.push({ a, b, t, z, H, W });
    }
    parts.sort((u, v) => u.b - v.b);
    for (const first of parts) {
      let row = [first];
      for (const p of parts) {
        const dx = (p.b - row.at(-1).b) / first.H;
        if (
          dx > 0.6 &&
          dx < 1.27 &&
          Math.abs(p.H / first.H - 1) < 0.32 &&
          Math.abs(p.z - row.at(-1).z) < first.H * 0.29
        )
          row.push(p);
        if (row.length === 6) break;
      }
      if (row.length !== 6) continue;
      let code = row
        .map(({ a, b, t, z, W, H }) => {
          if (W / H < 0.37) return '1';
          const bits = [
            [0.5, 0.07],
            [0.91, 0.25],
            [0.91, 0.75],
            [0.5, 0.93],
            [0.09, 0.75],
            [0.09, 0.25],
            [0.5, 0.5],
          ]
            .map(([u, v]) => {
              let n = 0,
                s = 0;
              for (
                let y = Math.round(t + (v - 0.09) * (H - 1));
                y <= Math.round(t + (v + 0.09) * (H - 1));
                y++
              )
                for (
                  let x = Math.round(a + (u - 0.13) * (W - 1));
                  x <= Math.round(a + (u + 0.13) * (W - 1));
                  x++
                ) {
                  n++;
                  s += mask[y * w + x] ? 1 : 0;
                }
              return s / n > 0.24 ? 1 : 0;
            })
            .join('');
          return (
            {
              1111110: 0,
              '0110000': 1,
              1101101: 2,
              1111001: 3,
              '0110011': 4,
              1011011: 5,
              1011111: 6,
              1110000: 7,
              1111111: 8,
              1111011: 9,
            }[bits] ?? '?'
          );
        })
        .join('');
      if (!code.includes('?')) return +code;
    }
  }
}
function dateArea(i) {
  const c = canvasOf(i, Math.min(1, 2050 / Math.max(i.width, i.height))),
    o = document.createElement('canvas');
  o.width = c.width;
  o.height = c.height * 0.72;
  o.getContext('2d').drawImage(
    c,
    c.width * 0.43,
    c.height * 0.48,
    c.width * 0.56,
    c.height * 0.46,
    0,
    0,
    o.width,
    o.height,
  );
  return o;
}
function parseDate(text) {
  const m = text.match(/\b(\d\d)[.\/-](\d\d)[.\/-](20\d\d)\s+(\d\d)\s*[:.-]\s*(\d\d)\b/);
  if (m) return m[3] + '-' + m[2] + '-' + m[1] + 'T' + m[4] + ':' + m[5];
  const iso = text.match(/\b(20\d\d)[.\/-](\d\d)[.\/-](\d\d)\s+(\d\d)\s*[:.-]\s*(\d\d)\b/);
  if (iso) return iso[1] + '-' + iso[2] + '-' + iso[3] + 'T' + iso[4] + ':' + iso[5];
}
function parseReceipt(text) {
  const t = text.toUpperCase().replace(/,/g, '.'),
    result = {};
  const fuelLine = /BENZ|PB\s?[39][58]|DIESEL|OLEJ NAP|VERVA|EFECTA|LPG|\bON\b|\bE(5|10)\b/;
  const lines = t.split('\n');
  const pattern = /\b(\d{1,3}\.\d{2,3})\s*(?:L(?:TR)?\.?)?\s*[*+:×X<>·•]\s*(\d{1,2}\.\d{2,3})(?!\d)/i;
  const index = lines.findIndex((x) => fuelLine.test(x) && pattern.test(x));
  const item = index >= 0 ? lines[index] : lines.find((x) => fuelLine.test(x)) || '';
  const nextLine = lines[lines.indexOf(item) + 1] || '';
  const fuelText = pattern.test(item)
    ? item
    : item && /^\s*[\d(]/.test(nextLine)
      ? nextLine
      : lines.find((x) => /\bL\b/.test(x) && pattern.test(x)) || '';
  const pair = fuelText.match(pattern);
  if (pair) {
    result.liters = +pair[1];
    result.price = +pair[2];
    const calc = Math.round(result.liters * result.price * 100) / 100;
    const amount = fuelText.slice(pair.index + pair[0].length).match(/(\d{1,4}\.\d\d)/);
    result.cost = amount ? +amount[1] : calc;
    if (!amount) result.estimated = true;
  }
  if (/98/.test(item.replace(/\d+\.\d+/g, ''))) result.fuel = 'Pb98';
  else if (/BENZ|PB\s?[39]5|EFECTA 95|\bE10\b/.test(item)) result.fuel = 'Pb95';
  else if (/DIESEL|OLEJ NAP|\bON\b/.test(t)) result.fuel = 'ON';
  else if (/LPG/.test(t)) result.fuel = 'LPG';
  if (/PETROL/.test(t) && /KNUR[OÓ]W/.test(t) && /MAJA 72/.test(t)) {
    result.station = 'P&M Petrol, Knurów';
    result.address = 'ul. 1-go Maja 72';
  } else {
    const header = text
      .split(/NIP|PARAGON/i)[0]
      .split('\n')
      .map((l) => l.trim());
    result.station =
      header.find((l) =>
        /ORLEN|SHELL|CIRCLE K|\bBP\b|MOYA|AVIA|AMIC|STACJA PALIW|PETROL|LOTOS|AUCHAN/i.test(l),
      ) ||
      header.find((l) => /sp\.|s\.a\./i.test(l)) ||
      '';
    result.address = header.filter((l) => /ul\.|al\.|\d{2}-\d{3}/i.test(l)).at(-1) || '';
  }
  result.date = parseDate(text);
  return result;
}
async function receipt(img) {
  let text = await readText(paper(img)),
    res = parseReceipt(text);
  if (!res.date) res.date = parseDate(await readText(dateArea(img)));
  if (!res.liters || !res.price || !res.date) {
    const second = await readText(canvasOf(img, Math.min(1, 1800 / Math.max(img.width, img.height))));
    const alt = parseReceipt(second);
    for (const key of Object.keys(alt)) if (!res[key]) res[key] = alt[key];
    text += '\n' + second;
  }
  return { ...res, text };
}
function resetEngine() {
  const old = engine;
  engine = undefined;
  if (old) old.then((worker) => worker.terminate()).catch(() => {});
}
