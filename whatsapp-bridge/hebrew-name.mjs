/**
 * Hebrew first names → uppercase ASCII for Shopify coupon codes.
 *
 * Common Israeli names hit a dictionary (לורין → LORIN). Anything else
 * goes through a phonetic fallback: niqqud is stripped, final letters fold
 * to their regular form, consonants map to Latin, and ו/י supply vowels.
 * A default A is placed between consonants that have no vowel letter, then
 * repeated Latin letters collapse (שלוםם-style doubles, not English "ANNA").
 * The result is only A–Z, digits, and hyphens.
 */

const NIQQUD = /[\u0591-\u05C7]/g;
const GERESH = /['\u2019\u02BC\u05F3]/;

const SOFIT = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };

const GERESH_CONSONANT = { 'ג': 'J', 'ז': 'ZH', 'צ': 'CH', 'ת': 'TH', 'ח': 'CH' };

const CONSONANT = {
  ב: 'B',
  ג: 'G',
  ד: 'D',
  ז: 'Z',
  ח: 'CH',
  ט: 'T',
  כ: 'K',
  ל: 'L',
  מ: 'M',
  נ: 'N',
  ס: 'S',
  צ: 'TZ',
  ק: 'K',
  ר: 'R',
  ש: 'SH',
  ת: 'T',
};

const NAME_LIST = `
# Spellings Mor asked for, plus the usual Israeli forms of those names
לורין LORIN
לוריין LORIN
מור MOR
מיכל MICHAL
נועה NOA
מאיה MAYA
שירה SHIRA
תמר TAMAR
יעל YAEL
דנה DANA
רוני RONI
עומר OMER
דניאל DANIEL
איתי ITAI
אורי ORI
אבי AVI
יוסי YOSSI
לירון LIRON
שני SHANI
עדי ADI
גל GAL
הילה HILA
לינוי LINOY
קורל CORAL
אגם AGAM
אביגיל AVIGAIL
אביגייל AVIGAIL
אסתר ESTHER
שרה SARAH
רבקה RIVKA
רחל RACHEL
נועם NOAM
נעם NOAM

# More first names the phonetic fallback would miss or spell oddly
אביטל AVITAL
אביבה AVIVA
אברהם AVRAHAM
אדם ADAM
אהרון AHARON
אהרן AHARON
אוהד OHAD
אופיר OFIR
אופק OFEK
אור OR
אורית ORIT
אורן OREN
אורנה ORNA
אדווה ADVA
אייל EYAL
איילה AYALA
אילן ILAN
אילנה ILANA
איתמר ITAMAR
איתן EITAN
אלה ELLA
אלון ALON
אלונה ALONA
אלי ELI
אליהו ELIYAHU
אלינור ELINOR
אליעזר ELIEZER
אלמה ALMA
אלמוג ALMOG
אלעד ELAD
אמה EMMA
אמילי EMILY
אמיר AMIR
אסף ASAF
אפרת EFRAT
אריאל ARIEL
אריאלה ARIELLA
ארז EREZ
אריה ARYE
בועז BOAZ
בן BEN
בנימין BINYAMIN
בר BAR
ברק BARAK
בתאל BATEL
גבריאל GAVRIEL
גד GAD
גוני GONI
גיא GUY
גיל GIL
גילי GILI
גלית GALIT
גפן GEFEN
דוד DAVID
דן DAN
דני DANI
דפנה DAPHNE
דקל DEKEL
דקלה DIKLA
הדס HADAS
הדר HADAR
הלל HILLEL
ורד VERED
זאב ZEEV
זהבה ZAHAVA
זוהר ZOHAR
זיו ZIV
חגי HAGAI
חגית HAGIT
חוה CHAVA
חיים CHAIM
חן CHEN
חנה HANNA
חנן HANAN
חני HANI
טליה TALIA
טל TAL
יאיר YAIR
יהודה YEHUDA
יהונתן YEHONATAN
יהלי YAHLI
יואב YOAV
יואל YOEL
יונתן YONATAN
יוסף YOSEF
יובל YUVAL
יחזקאל YEHEZKEL
ינון YINON
יעקב YAAKOV
יפה YAFA
יפית YAFIT
יצחק YITZHAK
ירדן YARDEN
ירון YARON
ירין YARIN
ישראל ISRAEL
ישעיהו YESHAYAHU
כרמל CARMEL
כליל KLIL
לאה LEAH
לביא LAVI
ליאון LEON
ליאור LIOR
ליאורה LIORA
ליאם LIAM
ליאל LIEL
ליבי LIBI
ליה LIYA
ליהי LIHI
ליטל LITAL
לירז LIRAZ
לירן LIRAN
מאור MAOR
מאי MAY
מיה MIA
מיכאל MICHAEL
מיקה MIKA
מירב MERAV
מלכה MALKA
מנחם MENACHEM
מעיין MAAYAN
מרדכי MORDECHAI
מרים MIRIAM
משה MOSHE
מתן MATAN
מתניה MATANYA
מורן MORAN
נבו NEVO
נדב NADAV
נוי NOY
נויה NOYA
נח NOAH
נטע NETA
נטלי NATALI
נגה NOGA
נעמה NAAMA
ניצן NITZAN
ניר NIR
נינה NINA
נפתלי NAFTALI
נתנאל NETANEL
ספיר SAPIR
סמדר SAMDAR
עדן EDEN
עוז OZ
עומרי OMRI
עופרי OFRI
עידו IDO
עידן IDAN
עילי ILAY
עינב EINAV
עמוס AMOS
עמית AMIT
ענבר INBAR
ענת ANAT
עלמה ALMA
ערן ERAN
פנחס PINCHAS
פנינה PNINA
צבי ZVI
צפריר TZAFRIR
קרן KEREN
ראובן REUVEN
רונית RONIT
רומי ROMI
רונה RONA
רועי ROI
רות RUTH
רותם ROTEM
רינת RINAT
רן RAN
רפאל RAFAEL
רון RON
שגב SEGEV
שחר SHACHAR
שי SHAI
שיר SHIR
שיראל SHIREL
שירן SHIRAN
שלום SHALOM
שלומי SHLOMI
שלמה SHLOMO
שמואל SHMUEL
שקד SHAKED
תהילה TEHILA
תום TOM
תומר TOMER
תמרה TAMARA
תמיר TAMIR
`;

function loadNames(list) {
  const map = new Map();
  for (const line of list.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [hebrew, english] = trimmed.split(/\s+/);
    if (!hebrew || !english) throw new Error(`bad name row: ${trimmed}`);
    if (map.has(hebrew)) throw new Error(`duplicate Hebrew name: ${hebrew}`);
    if (!/^[\u05D0-\u05EA]+$/.test(hebrew)) throw new Error(`bad Hebrew key: ${hebrew}`);
    if (!/^[A-Z]+$/.test(english)) throw new Error(`bad English spelling: ${hebrew} ${english}`);
    map.set(hebrew, english);
  }
  return map;
}

const NAMES = loadNames(NAME_LIST);

function dictionaryKey(raw) {
  return [...String(raw || '').replace(NIQQUD, '')]
    .filter((ch) => ch >= '\u05D0' && ch <= '\u05EA')
    .join('');
}

function collapseDuplicateLatin(token) {
  return String(token || '').replace(/([A-Z])\1+/g, '$1');
}

function clipToken(token) {
  const value = String(token || '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  if (!/[A-Z]/.test(value)) return null;
  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(value)) return null;
  return value;
}

function isGeresh(ch) {
  return Boolean(ch) && GERESH.test(ch);
}

function tokenizeHebrew(raw) {
  const chars = [...String(raw || '').replace(NIQQUD, '')];
  const tokens = [];
  for (let i = 0; i < chars.length; i += 1) {
    let ch = chars[i];
    if (SOFIT[ch]) ch = SOFIT[ch];
    if (isGeresh(chars[i + 1]) && GERESH_CONSONANT[ch]) {
      tokens.push({ kind: 'cons', lat: GERESH_CONSONANT[ch] });
      i += 1;
      continue;
    }
    if (ch === 'א' || ch === 'ע' || ch === 'ה' || ch === 'ו' || ch === 'י' || ch === 'ב' || ch === 'פ' || CONSONANT[ch]) {
      tokens.push({ kind: 'letter', ch });
    }
  }
  return tokens;
}

function endsWithVowel(out) {
  return /[AEIOU]$/.test(out);
}

/**
 * Unpointed phonetic spelling.
 * ו between consonants is O (לורין → LORIN). י in that spot is I.
 * י after a vowel, including a final י, is Y (לינוי → LINOY).
 * Final ה is the "a" of דנה / הילה. א and ע are vowel carriers.
 * ב and פ after the first letter are V and F.
 */
function phoneticHebrew(raw) {
  const tokens = tokenizeHebrew(raw);
  let out = '';

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.kind === 'cons') {
      if (out && !endsWithVowel(out)) out += 'A';
      out += token.lat;
      continue;
    }

    const ch = token.ch;
    const next = tokens[i + 1];
    const last = i === tokens.length - 1;

    if (ch === 'ו' && next?.ch === 'ו') {
      if (out && !endsWithVowel(out)) out += 'A';
      out += 'V';
      i += 1;
      continue;
    }

    if (ch === 'י' && next?.ch === 'י') {
      out += endsWithVowel(out) ? 'Y' : 'I';
      i += 1;
      continue;
    }

    if (ch === 'א' || ch === 'ע') {
      const nextIsMater = next?.ch === 'ו' || next?.ch === 'י';
      if (i === 0 && nextIsMater) continue;
      if (endsWithVowel(out) && next && next.ch !== 'ה' && next.ch !== 'ו' && next.ch !== 'י') {
        out += 'E';
        continue;
      }
      if (!endsWithVowel(out)) out += 'A';
      continue;
    }

    if (ch === 'ה') {
      if (last) {
        out += 'A';
        continue;
      }
      if (out && !endsWithVowel(out)) out += 'A';
      out += 'H';
      continue;
    }

    if (ch === 'ו') {
      if (i === 0) {
        out += 'V';
        continue;
      }
      out += endsWithVowel(out) ? 'V' : 'O';
      continue;
    }

    if (ch === 'י') {
      if (i === 0) {
        out += 'Y';
        continue;
      }
      if (!endsWithVowel(out)) out += 'I';
      else out += 'Y';
      continue;
    }

    let lat = CONSONANT[ch];
    if (ch === 'ב') lat = i === 0 ? 'B' : 'V';
    if (ch === 'פ') lat = i === 0 ? 'P' : 'F';
    if (!lat) continue;
    if (out && !endsWithVowel(out)) out += 'A';
    out += lat;
  }

  return collapseDuplicateLatin(out);
}

function latinToken(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-');
}

function digitsOf(raw) {
  return String(raw || '').replace(/\D/g, '');
}

function mixedToken(raw) {
  const chars = [...String(raw || '').normalize('NFD').replace(/\p{M}+/gu, '')];
  let out = '';
  let hebrewRun = '';

  const flushHebrew = () => {
    if (!hebrewRun) return;
    const key = dictionaryKey(hebrewRun);
    out += (key && NAMES.get(key)) || phoneticHebrew(hebrewRun) || '';
    hebrewRun = '';
  };

  for (const ch of chars) {
    if (/[\u0590-\u05FF]/.test(ch)) {
      hebrewRun += ch;
      continue;
    }
    flushHebrew();
    if (/[A-Za-z0-9]/.test(ch)) out += ch.toUpperCase();
    else if (out && !out.endsWith('-')) out += '-';
  }
  flushHebrew();
  return out;
}

/**
 * Uppercase ASCII token for the coupon, or null when the name has no usable letter.
 * Hebrew is transliterated. Latin is uppercased. Mixed names never keep Hebrew letters.
 */
export function englishCouponToken(raw) {
  const text = String(raw || '').trim();
  if (!text || text.includes('בוט')) return null;

  const hebrew = dictionaryKey(text);
  const hasLatin = /\p{Script=Latin}/u.test(text.normalize('NFD').replace(/\p{M}+/gu, ''));
  if (!hebrew && !hasLatin) return null;

  if (hebrew && !hasLatin) {
    const spelled = NAMES.get(hebrew) || phoneticHebrew(text);
    return clipToken(spelled + digitsOf(text));
  }
  if (!hebrew) return clipToken(latinToken(text));
  return clipToken(mixedToken(text));
}
