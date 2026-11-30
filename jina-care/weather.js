/* weather.js — 춘천 날씨(Open-Meteo) + 오늘의 옷차림
   네트워크가 없거나 날짜가 맞지 않으면 준비된 기본값으로 보여 줍니다. */
(function (G) {
  'use strict';

  var PLACE = { name: '춘천', lat: 37.8813, lon: 127.7298 };

  var FORECAST_URL = 'https://api.open-meteo.com/v1/forecast?latitude=' + PLACE.lat +
    '&longitude=' + PLACE.lon +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&hourly=temperature_2m,weather_code,precipitation_probability' +
    '&timezone=Asia%2FSeoul&forecast_days=3';
  var AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + PLACE.lat +
    '&longitude=' + PLACE.lon + '&hourly=pm10,pm2_5&timezone=Asia%2FSeoul&forecast_days=1';

  /* 2026-11-30 춘천 기준값 — 실시간을 못 받을 때 */
  var FALLBACK = {
    date: '2026-11-30', tmin: 1, tmax: 12, morning: 3, noon: 10,
    code: 2, rain: 0, pm10: 30, pm25: 15, source: 'fallback',
    hourly: [
      { h: 6, t: 2, code: 2, rain: 0 }, { h: 9, t: 4, code: 2, rain: 0 },
      { h: 12, t: 9, code: 2, rain: 0 }, { h: 15, t: 12, code: 2, rain: 0 },
      { h: 18, t: 10, code: 1, rain: 0 }
    ]
  };

  function codeInfo(c) {
    var t = { 0: '맑음', 1: '대체로 맑음', 2: '구름 조금', 3: '흐림', 45: '안개', 48: '안개', 51: '이슬비', 53: '이슬비', 55: '이슬비', 61: '비', 63: '비', 65: '비', 66: '어는 비', 67: '어는 비', 71: '눈', 73: '눈', 75: '눈', 77: '눈', 80: '소나기', 81: '소나기', 82: '소나기', 85: '눈 소나기', 86: '눈 소나기', 95: '천둥번개', 96: '천둥번개', 99: '천둥번개' }[c] || '흐림';
    var i = c === 0 ? '☀️' : c === 1 ? '🌤️' : c === 2 ? '⛅' : c === 3 ? '☁️' :
      (c === 45 || c === 48) ? '🌫️' : (c >= 71 && c <= 77) ? '🌨️' :
        (c >= 95) ? '⛈️' : (c >= 51) ? '🌦️' : '☁️';
    return { text: t, icon: i };
  }

  function airGrade(pm10, pm25) {
    if (typeof pm10 !== 'number' || typeof pm25 !== 'number') return 'normal';
    if (pm10 > 80 || pm25 > 35) return 'bad';
    if (pm10 > 30 || pm25 > 15) return 'normal';
    return 'good';
  }
  function airLabel(g) { return g === 'bad' ? '나쁨' : g === 'normal' ? '보통' : '좋음'; }

  /* API 응답 → 화면에 쓸 값 */
  function parse(fc, aq, todayISO) {
    if (!fc || !fc.daily || !fc.daily.time) return null;
    var idx = fc.daily.time.indexOf(todayISO);
    if (idx < 0) return null;
    var out = {
      date: todayISO,
      tmin: Math.round(fc.daily.temperature_2m_min[idx]),
      tmax: Math.round(fc.daily.temperature_2m_max[idx]),
      code: fc.daily.weather_code[idx],
      rain: Math.round(fc.daily.precipitation_probability_max[idx] || 0),
      source: 'live'
    };
    var h = fc.hourly || {};
    var times = h.time || [];
    var at = function (hour) {
      var key = todayISO + 'T' + (hour < 10 ? '0' : '') + hour + ':00';
      var i = times.indexOf(key);
      return i < 0 ? null : i;
    };
    var i8 = at(8), i12 = at(12);
    out.morning = i8 != null ? Math.round(h.temperature_2m[i8]) : out.tmin;
    out.noon = i12 != null ? Math.round(h.temperature_2m[i12]) : Math.round((out.tmin + out.tmax) / 2);
    out.hourly = [];
    [6, 9, 12, 15, 18].forEach(function (hh) {
      var i = at(hh);
      if (i != null) out.hourly.push({ h: hh, t: Math.round(h.temperature_2m[i]), code: h.weather_code[i], rain: Math.round(h.precipitation_probability[i] || 0) });
    });
    out.pm10 = null; out.pm25 = null;
    if (aq && aq.hourly && aq.hourly.time) {
      var k = aq.hourly.time.indexOf(todayISO + 'T08:00');
      if (k < 0) k = 0;
      out.pm10 = Math.round(aq.hourly.pm10[k]);
      out.pm25 = Math.round(aq.hourly.pm2_5[k]);
    }
    out.air = airGrade(out.pm10, out.pm25);
    return out;
  }

  /* 날씨 → 옷차림·준비물 (나이 구분 없이 한 벌) */
  function outfit(w) {
    var O = G.Content.OUTFIT;
    var tier = O.tiers[0];
    for (var i = 0; i < O.tiers.length; i++) { if (w.morning <= O.tiers[i].max) { tier = O.tiers[i]; break; } }
    var diff = w.tmax - w.morning;
    var layers = [
      { label: '이너', value: tier.inner || '기본 이너 (없어도 됨)' },
      { label: '상의', value: tier.top },
      { label: '겉옷', value: tier.outer },
      { label: '하의', value: tier.bottom }
    ];
    var notes = [];
    if (diff >= 8) notes.push('아침 ' + w.morning + '°C → 낮 ' + w.tmax + '°C로 ' + diff + '도 차이가 납니다. 벗어서 가방에 넣을 수 있는 겉옷이 좋습니다.');
    if (w.morning <= 3) notes.push('아침 바람이 차니 목을 감싸는 목도리 하나가 하루 컨디션을 바꿉니다.');
    if (w.morning <= 0) notes.push('영하 가까운 아침입니다. 장갑과 귀마개까지 챙기세요.');
    if (w.tmax >= 15 && w.morning <= 5) notes.push('낮에는 따뜻해집니다. 두꺼운 겉옷보다 얇은 겹옷이 낫습니다.');

    var rainLine = O.rain[O.rain.length - 1];
    for (var r = 0; r < O.rain.length; r++) { if (w.rain >= O.rain[r].min) { rainLine = O.rain[r]; break; } }
    var airLine = O.air[0];
    for (var a = 0; a < O.air.length; a++) { if (w.air === O.air[a].grade) { airLine = O.air[a]; break; } }

    var prep = [];
    if (w.rain >= 30) prep.push({ icon: '☂️', text: '우산' });
    if (w.air === 'bad') prep.push({ icon: '😷', text: 'KF80 마스크' });
    if (w.morning <= 5) prep.push({ icon: '🧣', text: '목도리·장갑' });
    if (w.morning <= 8) prep.push({ icon: '🥤', text: '따뜻한 물병' });
    if (!prep.length) prep.push({ icon: '🙂', text: '특별히 챙길 것 없이 가벼운 차림' });

    var line = tier.outer + '까지 입고 나가면 아침 ' + w.morning + '°C는 견딥니다. ' +
      (diff >= 8 ? '낮에 더우면 겉옷만 벗으세요.' : '낮까지 비슷하게 이어집니다.');

    return {
      tier: tier, layers: layers, notes: notes, prep: prep,
      rainIcon: rainLine.icon, rainText: rainLine.text,
      airIcon: airLine.icon, airText: airLine.text, line: line
    };
  }

  function fallback(todayISO) {
    var f = {};
    for (var k in FALLBACK) f[k] = FALLBACK[k];
    f.date = todayISO;
    f.air = airGrade(f.pm10, f.pm25);
    return f;
  }

  /* 브라우저에서 실시간 날씨 불러오기 (실패하면 기본값) */
  function load(todayISO) {
    if (typeof fetch !== 'function') return Promise.resolve(fallback(todayISO));
    function get(url) {
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .then(function (j) { if (timer) clearTimeout(timer); return j; })
        .catch(function () { if (timer) clearTimeout(timer); return null; });
    }
    return Promise.all([get(FORECAST_URL), get(AIR_URL)]).then(function (res) {
      var parsed = parse(res[0], res[1], todayISO);
      if (!parsed) return fallback(todayISO);
      if (parsed.pm10 == null) { parsed.pm10 = FALLBACK.pm10; parsed.pm25 = FALLBACK.pm25; parsed.air = airGrade(parsed.pm10, parsed.pm25); }
      return parsed;
    })['catch'](function () { return fallback(todayISO); });
  }

  G.Weather = {
    PLACE: PLACE, FALLBACK: FALLBACK, FORECAST_URL: FORECAST_URL, AIR_URL: AIR_URL,
    codeInfo: codeInfo, airGrade: airGrade, airLabel: airLabel,
    parse: parse, outfit: outfit, load: load, fallback: fallback
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
