// Memoria de videos: guarda el contenido (transcripción, título, URL) de videos que ARIA vio en la PC.
// Persiste en localStorage bajo 'asagi-videos-v1'. Sin servidores (Regla v2).
// PURO sobre la lista; el store es la única parte con efecto.
(function () {
  'use strict';

  const CLAVE = 'asagi-videos-v1';

  function _leer(store) {
    try {
      if (store && store.getItem) {
        const raw = store.getItem(CLAVE);
        const arr = JSON.parse(raw || '[]');
        return Array.isArray(arr) ? arr : [];
      }
    } catch (e) {}
    return [];
  }

  function _guardar(store, arr) {
    try {
      if (store && store.setItem) store.setItem(CLAVE, JSON.stringify(arr));
    } catch (e) {}
  }

  // Guarda un video. Dedup por URL: si ya existe, actualiza el contenido.
  function guardar(store, video) {
    const url = String((video && video.url) || '').trim();
    if (!url) return false;
    const titulo = String((video && video.titulo) || '').trim();
    const texto = String((video && video.texto) || '').trim();
    if (!texto) return false;
    const arr = _leer(store);
    const idx = arr.findIndex((v) => v.url === url);
    const item = { url, titulo: titulo || url, texto, ts: Date.now() / 1000 };
    if (idx >= 0) arr[idx] = item; else arr.push(item);
    _guardar(store, arr);
    return true;
  }

  // Busca videos por texto (título o contenido) o por URL exacta.
  function buscar(store, consulta, k) {
    k = k || 5;
    const arr = _leer(store);
    const q = String(consulta || '').toLowerCase().trim();
    if (!q) return arr.slice(-k).reverse();
    const res = [];
    for (const v of arr) {
      const hay = (v.titulo + ' ' + v.texto + ' ' + v.url).toLowerCase();
      let s = hay.includes(q) ? 5 : 0;
      for (const w of q.split(/\s+/).filter((x) => x.length > 2)) if (hay.includes(w)) s += 1;
      if (s > 0) res.push([s, v]);
    }
    res.sort((a, b) => b[0] - a[0]);
    return res.slice(0, k).map((x) => x[1]);
  }

  function todos(store) { return _leer(store).slice(); }
  function porUrl(store, url) { return _leer(store).find((v) => v.url === url) || null; }
  function cantidad(store) { return _leer(store).length; }

  // Formato legible para el chat.
  function formato(video) {
    if (!video) return 'No encontré ese video.';
    const t = video.texto || '';
    const recorte = t.length > 2000 ? t.slice(0, 2000) + '…' : t;
    return '📺 ' + (video.titulo || 'Video') + '\n' + video.url + '\n\n' + recorte;
  }

  const API = { guardar, buscar, todos, porUrl, cantidad, formato, CLAVE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiVideoMemoria = API;
})();
