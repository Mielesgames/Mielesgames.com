// The toolbox on /gereedschap: small tools for developers. Everything happens in this browser, nothing is sent.
// The focus clock is in js/focus.js.
//
// Every tool is a <section class="tool" id="..."> in gereedschap.html, and the hash of the URL chooses which one you see.
// The part "logic" does not touch the page. It is also under window.Gereedschap, so you can try it in the console.

(function () {
  const { both, unlock, toast } = window.Eggs;
  const $ = (id) => document.getElementById(id);
  const LANGUAGES = ['nl', 'en'];
  // The same text in both languages, made by a function that gets the language
  const bothOf = (make) => both(LANGUAGES.map(make));

  // ==================== logic ====================

  // An error with a text in both languages, and the place in the input when we know it
  class ToolError extends Error {
    constructor(nl, en, position) {
      super(en);
      this.pair = [nl, en];
      this.position = position;
    }
  }

  // ---------- JSON ----------
  // Reads JSON and writes it again. Numbers and strings are copied as they are: JSON.parse would change a long id
  // such as 12345678901234567890. indent 0 puts everything on one line.
  function formatJson(text, indent = 2) {
    let i = 0;
    const space = /[ \t\n\r]*/y;
    const string = /"(?:[^"\\\u0000-\u001f]+|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;
    const simple = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/y;
    const take = (regex) => {
      regex.lastIndex = i;
      const found = regex.exec(text);
      if (found) i = regex.lastIndex;
      return found && found[0];
    };
    const fail = (nl, en) => {
      throw i >= text.length
        ? new ToolError('De tekst houdt te vroeg op.', 'The text ends too early.', i)
        : new ToolError(nl, en, i);
    };
    const line = (depth) => (indent ? '\n' + ' '.repeat(indent * depth) : '');

    function readString() {
      if (text[i] === "'") fail('Hier staan enkele aanhalingstekens. JSON wil dubbele.', 'These are single quotes. JSON wants double ones.');
      return take(string) ?? fail('Deze tekst tussen aanhalingstekens klopt niet.', 'Something is wrong in this quoted text.');
    }

    function readList(open, close, depth, readItem) {
      i++;
      take(space);
      if (text[i] === close) {
        i++;
        return open + close;
      }
      const items = [];
      for (;;) {
        items.push(readItem());
        take(space);
        if (text[i] === close) {
          i++;
          return open + line(depth + 1) + items.join(',' + line(depth + 1)) + line(depth) + close;
        }
        if (text[i] !== ',') fail(`Hier hoort een komma of een ${close}`, `Expected a comma or a ${close}`);
        i++;
        take(space);
        if (text[i] === close) fail('Er staat een komma te veel voor dit haakje.', 'There is one comma too many before this bracket.');
      }
    }

    function readValue(depth) {
      take(space);
      if (text[i] === '{') {
        return readList('{', '}', depth, () => {
          take(space);
          if (text[i] !== '"' && text[i] !== "'") fail('Hier hoort een naam tussen dubbele aanhalingstekens.', 'Expected a name in double quotes.');
          const name = readString();
          take(space);
          if (text[i] !== ':') fail('Hier hoort een dubbele punt.', 'Expected a colon.');
          i++;
          return name + (indent ? ': ' : ':') + readValue(depth + 1);
        });
      }
      if (text[i] === '[') return readList('[', ']', depth, () => readValue(depth + 1));
      if (text[i] === '"' || text[i] === "'") return readString();
      return take(simple) ?? fail('Dit teken had ik hier niet verwacht.', 'I did not expect this character here.');
    }

    const result = readValue(0);
    take(space);
    if (i < text.length) fail('De JSON was al klaar, maar er komt nog iets achteraan.', 'The JSON was finished already, but there is more after it.');
    return result;
  }

  // ---------- Base64 and URL ----------
  const toBytes = (text) => new TextEncoder().encode(text);
  function toBase64(text) {
    let binary = '';
    for (const byte of toBytes(text)) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  // Also takes the URL version, with - and _ and without = at the end
  function fromBase64(text) {
    try {
      const binary = atob(text.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/'));
      return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    } catch {
      throw new ToolError('Dit is geen Base64 van een tekst.', 'This is not the Base64 of a text.');
    }
  }

  function toUrl(text) {
    try {
      return encodeURIComponent(text);
    } catch {
      throw new ToolError('Hier zit een half teken in.', 'There is half a character in this.');
    }
  }

  function fromUrl(text) {
    try {
      return decodeURIComponent(text);
    } catch {
      throw new ToolError('Er staat een % in zonder geldige code erachter.', 'There is a % without a valid code after it.');
    }
  }

  // ---------- JWT ----------
  function readJwt(text) {
    const parts = text.trim().replace(/^Bearer\s+/i, '').split('.');
    if (parts.length !== 3) throw new ToolError(`Een JWT heeft drie stukken met punten ertussen. Dit heeft er ${parts.length}.`, `A JWT has three parts with dots in between. This has ${parts.length}.`);
    const [header, payload] = parts.slice(0, 2).map((part) => {
      try {
        const json = fromBase64(part);
        return { text: formatJson(json), value: JSON.parse(json) };
      } catch {
        throw new ToolError('Dit lijkt op een JWT, maar er zit geen JSON in.', 'This looks like a JWT, but there is no JSON inside.');
      }
    });
    return { header, payload };
  }

  // ---------- time ----------
  // A Unix time in seconds, milliseconds, microseconds or nanoseconds, or a date as text
  function readTime(text) {
    const input = text.trim();
    let date;
    if (/^-?\d+(\.\d+)?$/.test(input)) {
      const number = Number(input);
      const size = Math.abs(number);
      date = new Date(size < 1e11 ? number * 1000 : size < 1e14 ? number : size < 1e17 ? number / 1e3 : number / 1e6);
    } else {
      date = new Date(input);
    }
    if (Number.isNaN(date.getTime())) throw new ToolError('Hier kan ik geen tijd van maken. Probeer 1700000000 of 2026-12-25 09:00.', 'I cannot read this as a time. Try 1700000000 or 2026-12-25 09:00.');
    return date;
  }

  function relative(date, now, language) {
    const seconds = Math.round((date - now) / 1000);
    const format = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
    for (const [unit, size] of [['year', 31557600], ['month', 2629800], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
      if (Math.abs(seconds) >= size) return format.format(Math.trunc(seconds / size), unit);
    }
    return format.format(seconds, 'second');
  }

  // ---------- colours ----------
  const brush = document.createElement('canvas').getContext('2d');
  // Everything css knows (names, rgb(), hsl()), as [r, g, b]
  function readColor(text) {
    const value = text.trim();
    const results = ['#000000', '#ffffff'].map((start) => {
      brush.fillStyle = start;
      brush.fillStyle = value;
      return brush.fillStyle;
    });
    if (results[0] !== results[1]) throw new ToolError(`"${value}" is geen kleur die ik ken.`, `"${value}" is not a colour I know.`);
    if (!/^#[0-9a-f]{6}$/.test(results[0])) throw new ToolError('Alleen gewone kleuren zonder doorzichtigheid.', 'Only plain colours, without transparency.');
    return [1, 3, 5].map((i) => parseInt(results[0].slice(i, i + 2), 16));
  }

  const toHex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
  function toHsl(rgb) {
    const [r, g, b] = rgb.map((v) => v / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return `hsl(${Math.round(h * 60) % 360} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
  }

  // The contrast of WCAG 2: from 1 (the same) to 21 (black and white)
  function contrast(one, two) {
    const light = (rgb) => {
      const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [a, b] = [light(one), light(two)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  // ---------- cron ----------
  const FIELDS = [
    { name: ['minuut', 'minute'], min: 0, max: 59 },
    { name: ['uur', 'hour'], min: 0, max: 23 },
    { name: ['dag van de maand', 'day of the month'], min: 1, max: 31 },
    { name: ['maand', 'month'], min: 1, max: 12, words: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] },
    { name: ['dag van de week', 'day of the week'], min: 0, max: 7, words: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
  ];
  const SHORT = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };

  function readCron(text) {
    const input = text.trim().toLowerCase();
    const parts = (SHORT[input] || input).split(/\s+/);
    if (parts.length !== 5) throw new ToolError(`Een cron-regel heeft vijf stukken: minuut, uur, dag, maand, weekdag. Dit zijn er ${input ? parts.length : 0}.`, `A cron line has five parts: minute, hour, day, month, weekday. This has ${input ? parts.length : 0}.`);
    return parts.map((part, index) => {
      const field = FIELDS[index];
      const wrong = () => new ToolError(`"${part}" klopt niet als ${field.name[0]}.`, `"${part}" is not a valid ${field.name[1]}.`);
      const number = (word) => {
        const place = field.words ? field.words.indexOf(word) : -1;
        const value = place >= 0 ? place + (index === 3 ? 1 : 0) : /^\d+$/.test(word) ? Number(word) : NaN;
        if (!(value >= field.min && value <= field.max)) throw wrong();
        return value;
      };
      const values = new Set();
      for (const piece of part.split(',')) {
        const [range, step, ...rest] = piece.split('/');
        if (rest.length || (step !== undefined && !/^[1-9]\d*$/.test(step))) throw wrong();
        let from = field.min;
        let to = index === 4 ? 6 : field.max;
        if (range !== '*') {
          const ends = range.split('-');
          if (ends.length > 2) throw wrong();
          from = number(ends[0]);
          if (ends.length === 2) to = number(ends[1]);
          else if (step === undefined) to = from;
          if (from > to) throw wrong();
        }
        for (let v = from; v <= to; v += Number(step || 1)) values.add(index === 4 ? v % 7 : v);
      }
      return { text: part, star: part.startsWith('*'), all: part === '*', values: [...values].sort((a, b) => a - b) };
    });
  }

  // Cron runs on a day when both the day and the weekday fit. But when both are filled in, one of them is enough
  function cronDay([, , day, month, weekday], date) {
    if (!month.values.includes(date.getMonth() + 1)) return false;
    const fits = [day.values.includes(date.getDate()), weekday.values.includes(date.getDay())];
    return day.star || weekday.star ? fits[0] && fits[1] : fits[0] || fits[1];
  }

  function nextCron(cron, count = 5, from = new Date()) {
    const found = [];
    // Nine years, because 29 February can be eight years away
    for (let i = 0; i < 366 * 9 && found.length < count; i++) {
      const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
      if (!cronDay(cron, day)) continue;
      for (const hour of cron[1].values) {
        for (const minute of cron[0].values) {
          const time = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
          // The hour that does not exist when summer time starts is skipped
          if (time > from && time.getHours() === hour && found.length < count) found.push(time);
        }
      }
    }
    return found;
  }

  function listOf(words, language, or = false) {
    if (words.length < 2) return words.join('');
    const joiner = language === 'nl' ? (or ? 'of' : 'en') : or ? 'or' : 'and';
    return `${words.slice(0, -1).join(', ')} ${joiner} ${words.at(-1)}`;
  }

  // 1,2,3,4,5 becomes "1 to 5"
  function spoken(values, language, name = String) {
    const isRow = values.length > 2 && values.every((v, i) => !i || v === values[i - 1] + 1);
    return isRow ? `${name(values[0])} ${language === 'nl' ? 't/m' : 'to'} ${name(values.at(-1))}` : listOf(values.map(name), language);
  }

  function explainCron(cron, language) {
    const [minute, hour, day, month, weekday] = cron;
    const nl = language === 'nl';
    const two = (n) => String(n).padStart(2, '0');
    // "*/15" is only really every 15 minutes when it fits in the hour
    const every = (field, size) => {
      const step = Number(/^\*\/(\d+)$/.exec(field.text)?.[1]);
      return step > 1 && size % step === 0 ? step : 0;
    };

    let time;
    if (minute.values.length * hour.values.length <= 6) {
      time = (nl ? 'om ' : 'at ') + listOf(hour.values.flatMap((h) => minute.values.map((m) => `${two(h)}:${two(m)}`)), language);
    } else {
      const minutes = every(minute, 60);
      const hours = every(hour, 24);
      time = minute.values.length === 60 ? (nl ? 'elke minuut' : 'every minute')
        : minutes ? (nl ? `elke ${minutes} minuten` : `every ${minutes} minutes`)
          : minute.text === '0' ? (nl ? 'op het hele uur' : 'on the hour')
            : (nl ? 'op minuut ' : 'at minute ') + spoken(minute.values, language);
      if (hours) time += nl ? `, om de ${hours} uur` : `, every ${hours} hours`;
      else if (hour.values.length < 24) time += (nl ? ', in het uur van ' : ', in the hour of ') + spoken(hour.values, language, (h) => `${two(h)}:00`);
    }

    const weekdayName = (d) => new Intl.DateTimeFormat(language, { weekday: 'long' }).format(new Date(2023, 0, 1 + d)); // 1 January 2023 was a Sunday
    const monthName = (m) => new Intl.DateTimeFormat(language, { month: 'long' }).format(new Date(2023, m - 1, 1));
    const days = [];
    if (!day.all) days.push((nl ? 'op dag ' : 'on day ') + spoken(day.values, language) + (nl ? ' van de maand' : ' of the month'));
    if (weekday.values.length < 7) {
      // Sunday goes last, so 0,6 is "saturday and sunday"
      const order = weekday.values.map((d) => d || 7).sort((a, b) => a - b);
      days.push((nl ? 'op ' : 'on ') + spoken(order, language, weekdayName));
    }
    const either = !day.star && !weekday.star;
    let text = days.length ? `${days.join(either ? (nl ? ' of ' : ' or ') : nl ? ', maar alleen ' : ', but only ')}, ${time}` : `${nl ? 'elke dag' : 'every day'}, ${time}`;
    if (month.values.length < 12) text += (nl ? ', in ' : ', in ') + spoken(month.values, language, monthName);
    return `${text[0].toUpperCase()}${text.slice(1)}.`;
  }

  function cronComment([minute, hour, , , weekday]) {
    if (minute.values.length === 60 && hour.values.length === 24) return ['Je server krijgt ook nooit rust.', 'Your server never gets a break.'];
    if (weekday.values.length === 1 && weekday.values[0] === 5 && hour.values.some((h) => h >= 15)) return ['Vrijdagmiddag. Dapper.', 'Friday afternoon. Brave.'];
    if (weekday.values.length === 1 && weekday.values[0] === 1 && hour.values[0] <= 9) return ['Oftewel: te vroeg.', 'In other words: too early.'];
    if (hour.values.length === 1 && hour.values[0] < 6) return ['Dan slaap jij. Hopelijk.', 'You will be asleep. Hopefully.'];
    return null;
  }

  // ---------- may I deploy? ----------
  // answer: 'no', 'maybe' or 'yes'
  function mayDeploy(date) {
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const hour = date.getHours();
    const say = (answer, nl, en) => ({ answer, text: [nl, en] });
    if (month === 12 && day >= 24 && day <= 26) return say('no', 'Het is kerst. Ga naar je familie.', 'It is Christmas. Go to your family.');
    if ((month === 12 && day === 31) || (month === 1 && day === 1)) return say('no', 'Vandaag gaat er buiten al genoeg de lucht in.', 'Enough things blow up outside today.');
    if (date.getDay() === 0 || date.getDay() === 6) return say('no', 'Het is weekend. Je laptop kan dicht.', 'It is the weekend. Your laptop can be closed.');
    if (hour < 6 || hour >= 20) return say('no', 'Ga slapen. De bug is er morgen ook nog.', 'Go to sleep. The bug will still be there tomorrow.');
    if (date.getDay() === 5 && hour >= 12) return say('no', 'Het is vrijdagmiddag. Je weet zelf ook wel waarom.', 'It is Friday afternoon. You know why.');
    if (hour >= 16) return say('no', 'Straks ga je naar huis, en dan gaat hij stuk.', 'You are going home soon, and that is when it breaks.');
    if (date.getDay() === 5) return say('maybe', 'Het is vrijdag. Alleen als je hem ook weer terug kunt draaien.', 'It is Friday. Only if you can roll it back.');
    if (hour < 9) return say('maybe', 'Drink eerst koffie.', 'Have a coffee first.');
    if (hour === 12) return say('maybe', 'Eet eerst je brood op.', 'Finish your lunch first.');
    return say('yes', 'De wind staat goed. Hijs de zeilen.', 'The wind is good. Set sail.');
  }

  window.Gereedschap = { formatJson, toBase64, fromBase64, toUrl, fromUrl, readJwt, readTime, readColor, toHex, toHsl, contrast, readCron, nextCron, explainCron, mayDeploy };

  // ==================== the page ====================

  // ---------- which tool you see ----------
  const tools = [...document.querySelectorAll('.tool')];
  const links = [...document.querySelectorAll('.tool-list a')];
  const started = {};
  function showTool() {
    const id = tools.some((tool) => `#${tool.id}` === location.hash) ? location.hash.slice(1) : tools[0].id;
    for (const tool of tools) tool.hidden = tool.id !== id;
    for (const link of links) {
      if (link.hash === `#${id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    started[id]?.();
  }
  addEventListener('hashchange', showTool);

  function showError(element, error) {
    if (!(error instanceof ToolError)) throw error;
    element.className = 'tool-message tool-error';
    element.innerHTML = both(error.pair);
  }

  function showMessage(element, pair) {
    element.className = 'tool-message';
    element.innerHTML = pair ? both(pair) : '';
  }

  // Buttons with data-copy="id" copy the text of that element
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy]');
    if (!button) return;
    const source = $(button.dataset.copy);
    const text = source.value ?? source.innerText;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast('📋', both(['Gekopieerd', 'Copied']), both(['Plakken moet je zelf doen.', 'The pasting is up to you.']));
    } catch {
      toast('📋', both(['Kopiëren lukte niet', 'Could not copy']), both(['Selecteer de tekst en druk op Ctrl+C.', 'Select the text and press Ctrl+C.']));
    }
  });

  // ---------- JSON ----------
  function runJson(indent) {
    const input = $('json-in');
    $('json-out').value = '';
    showMessage($('json-message'));
    if (!input.value.trim()) return;
    try {
      $('json-out').value = formatJson(input.value, indent);
      showMessage($('json-message'), ['Dit is geldige JSON.', 'This is valid JSON.']);
    } catch (error) {
      if (error instanceof RangeError) error = new ToolError('Dit zit te diep in elkaar voor mij.', 'This is nested too deep for me.', 0);
      showError($('json-message'), error);
      const before = input.value.slice(0, error.position).split('\n');
      $('json-message').innerHTML = both(['Dit is geen JSON. Dit is een hulpkreet.', 'This is not JSON. This is a cry for help.']) + '<br>'
        + both([`Regel ${before.length}, teken ${before.at(-1).length + 1}: ${error.pair[0]}`, `Line ${before.length}, character ${before.at(-1).length + 1}: ${error.pair[1]}`]);
      input.focus();
      input.setSelectionRange(error.position, error.position + 1);
    }
  }
  $('json-format').addEventListener('click', () => runJson(2));
  $('json-small').addEventListener('click', () => runJson(0));

  // ---------- Base64 and URL ----------
  for (const [id, change] of Object.entries({ 'to-base64': toBase64, 'from-base64': fromBase64, 'to-url': toUrl, 'from-url': fromUrl })) {
    $(id).addEventListener('click', () => {
      $('code-out').value = '';
      showMessage($('code-message'));
      try {
        $('code-out').value = change($('code-in').value);
      } catch (error) {
        showError($('code-message'), error);
      }
    });
  }

  // ---------- JWT ----------
  const moment = (date, language) => date.toLocaleString(language, { dateStyle: 'full', timeStyle: 'medium' });
  $('jwt-in').addEventListener('input', () => {
    $('jwt-header').textContent = '';
    $('jwt-payload').textContent = '';
    showMessage($('jwt-message'));
    if (!$('jwt-in').value.trim()) return;
    try {
      const { header, payload } = readJwt($('jwt-in').value);
      $('jwt-header').textContent = header.text;
      $('jwt-payload').textContent = payload.text;
      const now = Date.now();
      const lines = [];
      for (const [key, nl, en] of [['iat', 'Gemaakt', 'Issued'], ['nbf', 'Geldig vanaf', 'Valid from'], ['exp', 'Verloopt', 'Expires']]) {
        const seconds = payload.value?.[key];
        const date = new Date(seconds * 1000);
        if (typeof seconds !== 'number' || Number.isNaN(date.getTime())) continue;
        lines.push(bothOf((l) => `${l === 'nl' ? nl : en}: ${moment(date, l)} (${relative(date, now, l)})`));
        if (key === 'exp' && date <= now) lines.push(`<b>${both(['Deze token is verlopen.', 'This token has expired.'])}</b>`);
      }
      lines.push(both(['De handtekening is niet gecontroleerd, daar is de sleutel voor nodig.', 'The signature is not checked, that needs the key.']));
      $('jwt-message').innerHTML = lines.join('<br>');
    } catch (error) {
      showError($('jwt-message'), error);
    }
  });

  // ---------- UUID ----------
  const SHINY = 1000; // one in so many UUIDs is a shiny one
  function makeUuids() {
    const count = Math.min(100, Math.max(1, Math.floor(Number($('uuid-count').value)) || 1));
    $('uuid-count').value = count;
    let isLucky = false;
    $('uuid-out').innerHTML = Array.from({ length: count }, () => {
      const isShiny = Math.random() < 1 / SHINY;
      isLucky ||= isShiny;
      return `<span${isShiny ? ' class="shiny"' : ''}>${crypto.randomUUID()}</span>`;
    }).join('\n');
    if (isLucky) {
      toast('✨', both(['Een glimmende UUID!', 'A shiny UUID!']), both(['Hij werkt precies hetzelfde.', 'It works exactly the same.']));
      unlock('glimmend');
    }
  }
  $('uuid-make').addEventListener('click', makeUuids);
  started.uuid = () => $('uuid-out').textContent || makeUuids();

  // ---------- time ----------
  const END = new Date(2 ** 31 * 1000); // when a 32-bit clock overflows, in 2038
  function showTime() {
    try {
      const date = readTime($('time-in').value);
      const rows = [
        [['Seconden', 'Seconds'], Math.floor(date / 1000)],
        [['Milliseconden', 'Milliseconds'], date.getTime()],
        ['UTC', date.toISOString()],
        [['Jouw tijd', 'Your time'], (l) => moment(date, l)],
        [['Vanaf nu', 'From now'], (l) => relative(date, Date.now(), l)],
      ];
      $('time-out').innerHTML = rows.map(([name, value]) => `<dt>${Array.isArray(name) ? both(name) : name}</dt><dd><code>${typeof value === 'function' ? bothOf(value) : value}</code></dd>`).join('');
      showMessage($('time-message'));
    } catch (error) {
      $('time-out').innerHTML = '';
      showError($('time-message'), error);
    }
  }
  const setNow = () => {
    $('time-in').value = Math.floor(Date.now() / 1000);
    showTime();
  };
  $('time-in').addEventListener('input', showTime);
  $('time-now').addEventListener('click', setNow);
  started.tijd = () => {
    if (!$('time-in').value) setNow();
    const days = Math.ceil((END - Date.now()) / 86400000);
    showMessage($('time-end'), days > 0
      ? [`Nog ${days} dagen tot 19 januari 2038. Dan is de klok van oude 32-bits systemen vol. Jij hebt dan vast vrij.`, `${days} days until 19 January 2038, when the clock of old 32-bit systems is full. You probably have that day off.`]
      : ['Het is na 19 januari 2038, en deze pagina doet het nog.', 'It is after 19 January 2038, and this page still works.']);
  };

  // ---------- regex ----------
  // In a worker, because some patterns never finish. After a second we stop it, and the page keeps working
  const WORKER = `onmessage = ({ data: { pattern, flags, text } }) => {
    try {
      const regex = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
      const found = [];
      for (const match of text.matchAll(regex)) {
        found.push({ at: match.index, text: match[0], groups: match.slice(1), names: Object.entries(match.groups || {}) });
        if (!flags.includes('g') || found.length === 1000) break;
      }
      postMessage({ found });
    } catch (error) {
      postMessage({ error: error.message });
    }
  }`;
  let workerUrl;
  let worker;
  let timer;
  let waiting;
  function runRegex() {
    clearTimeout(timer);
    worker?.terminate();
    workerUrl ||= URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
    const text = $('regex-text').value;
    const message = $('regex-message');
    $('regex-out').textContent = text;
    $('regex-groups').innerHTML = '';
    showMessage(message);
    if (!$('regex-pattern').value) return;
    worker = new Worker(workerUrl);
    timer = setTimeout(() => {
      worker.terminate();
      showError(message, new ToolError('Deze regex was na een seconde nog bezig. Op je server ook.', 'This regex was still busy after a second. On your server too.'));
    }, 1000);
    worker.onmessage = ({ data: { found, error } }) => {
      clearTimeout(timer);
      worker.terminate();
      if (error) return showError(message, new ToolError(error, error));
      const pieces = [];
      let last = 0;
      for (const match of found) {
        const mark = document.createElement('mark');
        mark.textContent = match.text;
        pieces.push(text.slice(last, match.at), mark);
        last = match.at + match.text.length;
      }
      $('regex-out').replaceChildren(...pieces, text.slice(last));
      const n = found.length;
      showMessage(message, !n ? ['Niks gevonden.', 'No matches.'] : n === 1000 ? ['1000 gevonden, en toen ben ik gestopt.', '1000 matches, and then I stopped.'] : [`${n} gevonden.`, n === 1 ? '1 match.' : `${n} matches.`]);
      for (const match of found.slice(0, 50)) {
        if (!match.groups.length) break;
        const item = document.createElement('li');
        const names = new Map(match.names.map(([name, value]) => [value, name]));
        const code = document.createElement('code');
        code.textContent = `${match.text}  →  ${match.groups.map((group, i) => `${names.get(group) || i + 1}: ${group ?? '-'}`).join('   ')}`;
        item.append(code);
        $('regex-groups').append(item);
      }
    };
    worker.postMessage({ pattern: $('regex-pattern').value, flags: $('regex-flags').value.trim(), text });
  }
  for (const id of ['regex-pattern', 'regex-flags', 'regex-text']) {
    $(id).addEventListener('input', () => {
      clearTimeout(waiting);
      waiting = setTimeout(runRegex, 200);
    });
  }
  started.regex = runRegex;

  // ---------- colours ----------
  function showColors() {
    const out = $('color-out');
    try {
      const [front, back] = ['color-front', 'color-back'].map((id) => readColor($(id).value));
      const ratio = contrast(front, back);
      const example = $('color-example');
      example.style.color = toHex(front);
      example.style.background = toHex(back);
      out.innerHTML = [[['Tekst', 'Text'], front], [['Achtergrond', 'Background'], back]]
        .map(([name, rgb]) => `<dt>${both(name)}</dt><dd><code>${toHex(rgb)}</code> <code>rgb(${rgb.join(' ')})</code> <code>${toHsl(rgb)}</code></dd>`).join('');
      // Rounded down, so 4.499 does not look like it is enough
      const number = (Math.floor(ratio * 100) / 100).toFixed(2);
      showMessage($('color-message'), ratio >= 7 ? [`Contrast ${number}. Voldoet aan AAA, iedereen kan dit lezen.`, `Contrast ${number}. Meets AAA, everybody can read this.`]
        : ratio >= 4.5 ? [`Contrast ${number}. Voldoet aan AA.`, `Contrast ${number}. Meets AA.`]
          : ratio >= 3 ? [`Contrast ${number}. Alleen genoeg voor grote tekst (AA).`, `Contrast ${number}. Only enough for large text (AA).`]
            : [`Contrast ${number}. Te weinig. Alleen de designer kan dit lezen.`, `Contrast ${number}. Not enough. Only the designer can read this.`]);
    } catch (error) {
      out.innerHTML = '';
      showError($('color-message'), error);
    }
  }
  for (const id of ['color-front', 'color-back']) {
    const picker = $(`${id}-picker`);
    $(id).addEventListener('input', () => {
      showColors();
      try {
        picker.value = toHex(readColor($(id).value));
      } catch {
        // Still typing
      }
    });
    picker.addEventListener('input', () => {
      $(id).value = picker.value;
      showColors();
    });
  }
  started.kleur = showColors;

  // ---------- cron ----------
  function showCron() {
    $('cron-next').innerHTML = '';
    try {
      const cron = readCron($('cron-in').value);
      const comment = cronComment(cron);
      $('cron-message').className = 'tool-message tool-big';
      $('cron-message').innerHTML = bothOf((l) => explainCron(cron, l)) + (comment ? ' ' + both(comment) : '');
      const next = nextCron(cron);
      $('cron-next').innerHTML = next.length
        ? next.map((date) => `<li>${bothOf((l) => date.toLocaleString(l, { dateStyle: 'full', timeStyle: 'short' }))}</li>`).join('')
        : `<li>${both(['Nooit. Die dag bestaat niet.', 'Never. That day does not exist.'])}</li>`;
    } catch (error) {
      showError($('cron-message'), error);
    }
  }
  $('cron-in').addEventListener('input', showCron);
  started.cron = showCron;

  // ---------- may I deploy? ----------
  const ANSWERS = { yes: ['Ja.', 'Yes.'], maybe: ['Ja, maar…', 'Yes, but…'], no: ['Nee.', 'No.'] };
  function showDeploy() {
    const now = new Date();
    const { answer, text } = mayDeploy(now);
    $('deploy-answer').className = `deploy-answer deploy-${answer}`;
    $('deploy-answer').innerHTML = both(ANSWERS[answer]);
    $('deploy-reason').innerHTML = both(text);
    $('deploy-time').innerHTML = bothOf((l) => now.toLocaleString(l, { weekday: 'long', hour: '2-digit', minute: '2-digit' }));
  }
  started.deployen = showDeploy;
  setInterval(() => $('deployen').hidden || showDeploy(), 10000);

  // ---------- rubber duck ----------
  const DUCK = [
    '.....yyyy.......',
    '....yyyyyy......',
    '....yykyyyoo....',
    '....yyyyyyooo...',
    '....yyyyyy......',
    '.....yyyy.......',
    'y...yyyyyyy.....',
    'yy.yyyyyyyyy....',
    'yyyyyyddddyyy...',
    '.yyyyyydddyyy...',
    '.yyyyyyyyyyyy...',
    '..yyyyyyyyyy....',
  ];
  const DUCK_COLORS = { y: '#f1c40f', d: '#c99a00', o: '#e67e22', k: '#1d1336' };
  const duck = $('duck');
  const paint = duck.getContext('2d');
  DUCK.forEach((row, y) => [...row].forEach((c, x) => {
    if (!DUCK_COLORS[c]) return;
    paint.fillStyle = DUCK_COLORS[c];
    paint.fillRect(x, y, 1, 1);
  }));

  const QUESTIONS = [
    ['Kwak. Wat verwacht je dat er gebeurt, en wat gebeurt er echt?', 'Quack. What do you expect to happen, and what really happens?'],
    ['Kwak. Wat is het kleinste voorbeeld waarbij het fout gaat?', 'Quack. What is the smallest example that goes wrong?'],
    ['Kwak. Heb je de foutmelding helemaal gelezen? Ook het tweede stuk?', 'Quack. Did you read the whole error message? The second half too?'],
    ['Kwak. Wanneer werkte het nog, en wat is er sindsdien veranderd?', 'Quack. When did it still work, and what changed since then?'],
    ['Kwak. Weet je zeker dat jouw nieuwe code draait, en niet de oude?', 'Quack. Are you sure your new code is running, and not the old code?'],
    ['Kwak. Welke aanname heb je nog niet nagekeken?', 'Quack. Which assumption did you not check yet?'],
    ['Kwak. Wat staat er echt in die variabele? Niet wat er hoort te staan.', 'Quack. What is really in that variable? Not what should be in it.'],
    ['Kwak. Gaat het altijd fout, of alleen soms? Wat is er dan anders?', 'Quack. Does it always go wrong, or only sometimes? What is different then?'],
    ['Kwak.', 'Quack.'],
  ];
  let questions = [];
  function talk(who, content) {
    const item = document.createElement('li');
    item.className = `duck-${who}`;
    if (who === 'you') item.textContent = content;
    else item.innerHTML = both(content);
    $('duck-talk').append(item);
    item.scrollIntoView({ block: 'nearest' });
  }
  $('duck-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = $('duck-in').value.trim();
    if (!text) return;
    $('duck-in').value = '';
    talk('you', text);
    if (/\b(het werkt|hij doet het|it works|gelukt|fixed it)\b/i.test(text) && !/\b(niet|not|nooit|never|half)\b|n't\b|\?/i.test(text)) {
      talk('duck', ['KWAK! Ik heb niks gedaan. Graag gedaan.', 'QUACK! I did nothing. You are welcome.']);
      duck.classList.remove('duck-party');
      void duck.offsetWidth; // so the animation starts again
      duck.classList.add('duck-party');
      unlock('badeend');
      return;
    }
    if (!questions.length) questions = QUESTIONS.map((q) => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
    talk('duck', questions.pop());
  });
  // Enter sends, Shift+Enter makes a new line
  $('duck-in').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    $('duck-form').requestSubmit();
  });

  showTool();
})();
