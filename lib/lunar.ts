/**
 * Thuật toán đổi Dương lịch sang Âm lịch Việt Nam (Hồ Ngọc Đức, GMT+7)
 */
const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
const INT = Math.floor;

function jd(dd: number, mm: number, yy: number): number {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jdn = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jdn < 2299161) {
    jdn = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  }
  return jdn;
}

function newMoon(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T * T * T;
  const dr = Math.PI / 180;
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let dt: number;
  if (T < -11) {
    dt = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  } else {
    dt = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  return jd1 + C1 - dt;
}

function newMoonDay(k: number, tz: number): number {
  return INT(newMoon(k) + 0.5 + tz / 24);
}

function sunLong(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const dr = Math.PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  const L = (L0 + DL) * dr;
  return L - Math.PI * 2 * INT(L / (Math.PI * 2));
}

function sunLongIdx(day: number, tz: number): number {
  return INT((sunLong(day - 0.5 - tz / 24) / Math.PI) * 6);
}

function month11(yy: number, tz: number): number {
  const off = jd(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = newMoonDay(k, tz);
  if (sunLongIdx(nm, tz) >= 9) {
    nm = newMoonDay(k - 1, tz);
  }
  return nm;
}

function leapOffset(a11: number, tz: number): number {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let i = 1;
  let arc = sunLongIdx(newMoonDay(k + i, tz), tz);
  while (true) {
    const last = arc;
    i += 1;
    arc = sunLongIdx(newMoonDay(k + i, tz), tz);
    if (!(arc !== last && i < 14)) break;
  }
  return i - 1;
}

export function solarToLunar(dd: number, mm: number, yy: number, tz = 7) {
  const day = jd(dd, mm, yy);
  const k = INT((day - 2415021.076998695) / 29.530588853);
  let start = newMoonDay(k + 1, tz);
  if (start > day) {
    start = newMoonDay(k, tz);
  }
  let a11 = month11(yy, tz);
  let b11 = a11;
  let ly: number;
  if (a11 >= start) {
    ly = yy;
    a11 = month11(yy - 1, tz);
  } else {
    ly = yy + 1;
    b11 = month11(yy + 1, tz);
  }
  const ld = day - start + 1;
  const diff = INT((start - a11) / 29);
  let leap = false;
  let lm = diff + 11;
  if (b11 - a11 > 365) {
    const lo = leapOffset(a11, tz);
    if (diff >= lo) {
      lm = diff + 10;
      leap = diff === lo;
    }
  }
  if (lm > 12) lm -= 12;
  if (lm >= 11 && diff < 4) ly -= 1;

  const yearCanChi = `${CAN[(ly + 6) % 10]} ${CHI[(ly + 8) % 12]}`;
  const dayCanChi = `${CAN[(day + 9) % 10]} ${CHI[(day + 1) % 12]}`;

  return {
    day: ld,
    month: lm,
    year: ly,
    leap,
    yearCanChi,
    dayCanChi,
    formatted: `Âm lịch: ${ld}/${lm}${leap ? ' (nhuận)' : ''} (${yearCanChi})`
  };
}
