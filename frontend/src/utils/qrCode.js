/**
 * Minimal, zero-dependency ISO/IEC 18004 QR Code (Byte mode, ECC Level M) matrix generator.
 * Runs 100% locally in-browser so sensitive TOTP otpauth:// secrets never leave localhost.
 */

// GF(256) exp/log tables for Reed-Solomon (primitive polynomial 0x11D)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Array(data.length + ecLen).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Version specs for ECC Level M: [totalCodewords, ecPerBlock, [[numBlocks, dataCodewordsPerBlock], ...], alignmentPositions]
const QR_M_SPECS = {
  1: [26, 10, [[1, 16]], []],
  2: [44, 16, [[1, 28]], [6, 18]],
  3: [70, 26, [[1, 44]], [6, 22]],
  4: [100, 18, [[2, 32]], [6, 26]],
  5: [134, 24, [[2, 43]], [6, 30]],
  6: [172, 16, [[4, 27]], [6, 34]],
  7: [196, 18, [[4, 31]], [6, 22, 38]],
  8: [242, 22, [[2, 38], [2, 39]], [6, 24, 42]],
  9: [292, 22, [[3, 36], [2, 37]], [6, 26, 46]],
  10: [346, 26, [[4, 43], [1, 44]], [6, 28, 50]],
};

function getDataCapacityBytes(version) {
  const [, , groups] = QR_M_SPECS[version];
  const totalDataCw = groups.reduce((acc, [cnt, cw]) => acc + cnt * cw, 0);
  const countBits = version <= 9 ? 8 : 16;
  return Math.floor((totalDataCw * 8 - 4 - countBits) / 8);
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v++) {
    if (byteLen <= getDataCapacityBytes(v)) return v;
  }
  throw new Error('QR payload exceeds supported length.');
}

function encodeDataCodewords(bytes, version) {
  const [, , groups] = QR_M_SPECS[version];
  const totalDataCw = groups.reduce((acc, [cnt, cw]) => acc + cnt * cw, 0);
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = totalDataCw * 8;
  const term = Math.min(4, maxBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const pads = [0xec, 0x11];
  let pIdx = 0;
  while (bits.length < maxBits) {
    pushBits(pads[pIdx % 2], 8);
    pIdx++;
  }

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }
  return codewords;
}

function buildFinalCodewords(dataCw, version) {
  const [, ecPerBlock, groups] = QR_M_SPECS[version];
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;

  for (const [count, cwPerBlock] of groups) {
    for (let b = 0; b < count; b++) {
      const slice = dataCw.slice(offset, offset + cwPerBlock);
      offset += cwPerBlock;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEcc(slice, ecPerBlock));
    }
  }

  const out = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out.push(blk[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      out.push(blk[i]);
    }
  }
  return out;
}

function createMatrix(version) {
  const size = version * 4 + 17;
  const mod = Array.from({ length: size }, () => new Array(size).fill(null));
  const isFn = Array.from({ length: size }, () => new Array(size).fill(false));

  const setFn = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      mod[r][c] = val ? 1 : 0;
      isFn[r][c] = true;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFn(r, c, inOuter && (onBorder || inCore));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const alignPos = QR_M_SPECS[version][3];
  for (const r of alignPos) {
    for (const c of alignPos) {
      if (isFn[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFn(r + dr, c + dc, dark);
        }
      }
    }
  }

  // Dark module & reserve format info strips
  setFn(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (!isFn[8][i]) setFn(8, i, false);
    if (!isFn[i][8]) setFn(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    if (!isFn[8][size - 1 - i]) setFn(8, size - 1 - i, false);
    if (!isFn[size - 1 - i][8]) setFn(size - 1 - i, 8, false);
  }

  // Reserve version info for v >= 7
  if (version >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        setFn(i, size - 11 + j, false);
        setFn(size - 11 + j, i, false);
      }
    }
  }

  return { size, mod, isFn };
}

function placeCodewords(size, mod, isFn, codewords) {
  const bits = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) bits.push((cw >> i) & 1);
  }
  let idx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFn[r][c]) {
          mod[r][c] = idx < bits.length ? bits[idx++] : 0;
        }
      }
    }
    upward = !upward;
  }
}

function computeFormatBits(maskPattern) {
  // ECC M = 00
  const data = (0b00 << 3) | maskPattern;
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function computeVersionBits(version) {
  let rem = version << 12;
  const poly = 0b1111100100101;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 12);
  }
  return (version << 12) | rem;
}

function applyMaskAndFormat(size, baseMod, isFn, version, maskPattern) {
  const m = baseMod.map((row) => row.slice());
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFn[r][c]) continue;
      let invert = false;
      switch (maskPattern) {
        case 0: invert = (r + c) % 2 === 0; break;
        case 1: invert = r % 2 === 0; break;
        case 2: invert = c % 3 === 0; break;
        case 3: invert = (r + c) % 3 === 0; break;
        case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
        case 5: invert = ((r * c) % 2) + ((r * c) % 3) === 0; break;
        case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
      }
      if (invert) m[r][c] ^= 1;
    }
  }

  const fmt = computeFormatBits(maskPattern);
  for (let i = 0; i <= 5; i++) m[8][i] = (fmt >> i) & 1;
  m[8][7] = (fmt >> 6) & 1;
  m[8][8] = (fmt >> 7) & 1;
  m[7][8] = (fmt >> 8) & 1;
  for (let i = 9; i < 15; i++) m[14 - i][8] = (fmt >> i) & 1;

  for (let i = 0; i < 8; i++) m[size - 1 - i][8] = (fmt >> i) & 1;
  for (let i = 8; i < 15; i++) m[8][size - 15 + i] = (fmt >> i) & 1;

  if (version >= 7) {
    const vBits = computeVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      m[a][size - 11 + b] = bit;
      m[size - 11 + b][a] = bit;
    }
  }

  return m;
}

function penaltyScore(m) {
  const size = m.length;
  let score = 0;

  // Rule 1: 5+ consecutive same-color modules
  for (let r = 0; r < size; r++) {
    let runColor = m[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (m[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = m[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = m[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (m[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = m[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 4: dark ratio
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += m[r][c];
  }
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;

  return score;
}

export function generateQrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text || '')));
  const version = chooseVersion(bytes.length);
  const dataCw = encodeDataCodewords(bytes, version);
  const finalCw = buildFinalCodewords(dataCw, version);
  const { size, mod, isFn } = createMatrix(version);
  placeCodewords(size, mod, isFn, finalCw);

  let bestMatrix = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = applyMaskAndFormat(size, mod, isFn, version, mask);
    const sc = penaltyScore(candidate);
    if (sc < bestScore) {
      bestScore = sc;
      bestMatrix = candidate;
    }
  }
  return bestMatrix;
}
