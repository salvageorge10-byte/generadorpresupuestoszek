/* POST /api/armar  { ig, clave, datos }
   Lee el Instagram por Apify, guarda fotos y ficha en GitHub (propuestas/slug/ del repo,
   un solo commit) y devuelve el slug. La propuesta queda en /p/slug y lee la ficha de GitHub. */
const APIFY = 'https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-get-dataset-items';
const REPO = 'salvageorge10-byte/generadorpresupuestoszek';
const RAMA = 'main';
const RAW = 'https://raw.githubusercontent.com/' + REPO + '/' + RAMA + '/';

async function apify(input) {
  const r = await fetch(APIFY + '?timeout=240&token=' + process.env.APIFY_TOKEN, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input)
  });
  if (r.status === 402 || r.status === 403) { const e = new Error('Se terminó el crédito de Apify (la lectura de Instagram). Podés armarla sin fotos o esperar a que se renueve.'); e.sinCredito = true; throw e; }
  if (!r.ok) throw new Error('Apify respondió ' + r.status);
  return r.json();
}

async function gh(ruta, metodo, cuerpo) {
  const r = await fetch('https://api.github.com/repos/' + REPO + ruta, {
    method: metodo || 'GET',
    headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'zek-propuestas' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  if (!r.ok) throw new Error('GitHub respondió ' + r.status + ' en ' + ruta);
  return r.json();
}

/* sube varios archivos en un único commit; si otro commit se metió en el medio, reintenta */
async function commitear(archivos, mensaje) {
  const blobs = await Promise.all(archivos.map(a => gh('/git/blobs', 'POST', { content: a.buf.toString('base64'), encoding: 'base64' })));
  for (let intento = 0; intento < 3; intento++) {
    const ref = await gh('/git/ref/heads/' + RAMA);
    const base = await gh('/git/commits/' + ref.object.sha);
    const arbol = await gh('/git/trees', 'POST', {
      base_tree: base.tree.sha,
      tree: archivos.map((a, i) => ({ path: a.path, mode: '100644', type: 'blob', sha: blobs[i].sha }))
    });
    const commit = await gh('/git/commits', 'POST', { message: mensaje, tree: arbol.sha, parents: [ref.object.sha] });
    try { return await gh('/git/refs/heads/' + RAMA, 'PATCH', { sha: commit.sha }); }
    catch (e) { if (intento === 2) throw e; }
  }
}

/* primera frase del texto, sin hashtags ni emojis */
function titulo(caption) {
  let t = String(caption || '').replace(/#[\p{L}\p{N}_]+/gu, '').replace(/@[\w.]+/g, '')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  t = t.split(/(?<=[.!?¡])\s|[.!?]\s*$/)[0].replace(/^[\s"“'.,!¡\-–]+|[\s"”'.,!¡\-–:]+$/g, '');
  if (t.length < 4) return '';
  return t.length > 48 ? t.slice(0, 46).replace(/\s\S*$/, '') + '…' : t;
}

function limpio(linea) {
  return String(linea).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/[|•·]+/g, ' · ').replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/^[\s·,-]+|[\s·,-]+$/g, '').trim();
}

/* datos de la propuesta que manda crear-propuesta.html (plan, precio, moneda, notas) */
function datosPropuesta(d) {
  if (!d || typeof d !== 'object') return {};
  const txt = v => String(v == null ? '' : v).slice(0, 600);
  const planes = Array.isArray(d.planes) ? d.planes.slice(0, 2).map(p => ({ id: txt(p.id).slice(0, 20), m: Number(p.m) || 0 })) : [];
  const out = { n: txt(d.n).slice(0, 80), mo: txt(d.mo).slice(0, 3), f: txt(d.f).slice(0, 10), v: txt(d.v).slice(0, 3), pl: txt(d.pl), x: txt(d.x), lp: txt(d.lp), nt: txt(d.nt), planes };
  Object.keys(out).forEach(k => { if (out[k] === '' || (Array.isArray(out[k]) && !out[k].length)) delete out[k]; });
  return out;
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usá POST' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (!process.env.CLAVE || body.clave !== process.env.CLAVE) return res.status(401).json({ error: 'Clave incorrecta' });
    if (!process.env.GITHUB_TOKEN) return res.status(500).json({ error: 'Falta configurar GITHUB_TOKEN en el servidor' });
    const ig = String(body.ig || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[/?].*$/, '').toLowerCase();
    if (!/^[a-z0-9._]{1,30}$/.test(ig)) return res.status(400).json({ error: 'Ese @ no parece válido' });
    const slug = ig.replace(/[._]+/g, '-').replace(/^-+|-+$/g, '');

    /* sin lectura de Instagram (Apify sin crédito o caído): ficha solo con los datos de la propuesta */
    if (body.sinFotos) {
      const datos = Object.assign({ n: ig }, datosPropuesta(body.datos), { ig: ig });
      await commitear([{ path: 'propuestas/' + slug + '/ficha.json', buf: Buffer.from(JSON.stringify({ base: '', datos: datos }, null, 2)) }], 'Propuesta para @' + ig + ' (sin fotos)');
      return res.status(200).json({ ok: true, slug: slug, nombre: datos.n, fotos: 0 });
    }

    const url = 'https://www.instagram.com/' + ig + '/';
    const [perfiles, posts] = await Promise.all([
      apify({ directUrls: [url], resultsType: 'details', resultsLimit: 1 }),
      apify({ directUrls: [url], resultsType: 'posts', resultsLimit: 36 })
    ]);
    const p = perfiles[0];
    if (!p || p.error || !p.username) return res.status(404).json({ error: 'No encontré la cuenta @' + ig + ' (¿es privada o está mal escrita?)' });

    /* fotos: primero imágenes y carruseles, después videos; dentro de cada grupo, por likes */
    const vistos = new Set();
    const lista = (Array.isArray(posts) ? posts : []).filter(x => x && x.displayUrl && !x.error)
      .sort((a, b) => ((a.type === 'Video') - (b.type === 'Video')) || ((b.likesCount || 0) - (a.likesCount || 0)))
      .filter(x => !vistos.has(x.displayUrl) && vistos.add(x.displayUrl))
      .slice(0, 11);
    if (lista.length < 3) return res.status(422).json({ error: 'La cuenta tiene muy pocas fotos públicas para armar la propuesta' });

    const carpeta = 'propuestas/' + slug + '/';
    const bajadas = await Promise.all(lista.map(async (x, i) => {
      try {
        const r = await fetch(x.displayUrl);
        if (!r.ok) return null;
        return { path: carpeta + 'f' + i + '.jpg', buf: Buffer.from(await r.arrayBuffer()), n: titulo(x.caption) };
      } catch (e) { return null; }
    }));
    const archivos = bajadas.filter(Boolean);
    const fotos = archivos.map(a => ({ img: RAW + a.path, n: a.n }));
    if (fotos.length < 3) return res.status(422).json({ error: 'No se pudieron bajar las fotos de la cuenta' });

    const bio = String(p.biography || '').split('\n').map(limpio).filter(l => l && l.length <= 60);
    const n = p.fullName ? limpio(p.fullName) : ig;
    const habla = /whats|wa\.me|wpp|\b11\s?\d{4}|\+54/i.test((p.biography || '') + JSON.stringify(p.externalUrls || []));
    const datos = Object.assign({ n: n || ig }, datosPropuesta(body.datos), { ig: ig });

    const ficha = {
      base: '',
      datos: datos,
      foto: fotos[0].img,
      rubro: limpio(p.businessCategoryName || '') || '',
      canal: habla ? 'whatsapp' : 'instagram',
      catalogo: fotos.slice(1, 5),
      elegido: 0,
      carrito: fotos.slice(1, 3),
      demo: {
        titulo: 'Tu web ya tiene con qué arrancar.',
        texto: 'No hace falta producir nada nuevo: en tu Instagram ya está el material. Lo ordenamos para que quien llega entienda en segundos qué hacés y cómo escribirte.',
        cuenta: [Number(p.postsCount || 0), Number(p.followersCount || 0)].every(Boolean) ? Number(p.postsCount).toLocaleString('es-AR') + ' publicaciones, ' + Number(p.followersCount).toLocaleString('es-AR') + ' seguidores' : '',
        cifras: [
          [Number(p.postsCount || 0).toLocaleString('es-AR'), 'publicaciones en tu Instagram'],
          [Number(p.followersCount || 0).toLocaleString('es-AR'), 'seguidores que ya conocen lo que hacés']
        ].filter(c => c[0] !== '0'),
        datos: bio.slice(0, 5),
        fotos: fotos.slice(5, 11)
      }
    };

    archivos.push({ path: carpeta + 'ficha.json', buf: Buffer.from(JSON.stringify(ficha, null, 2)) });
    await commitear(archivos.map(a => ({ path: a.path, buf: a.buf })), 'Propuesta para @' + ig);
    res.status(200).json({ ok: true, slug: slug, nombre: datos.n, fotos: fotos.length });
  } catch (e) {
    if (e && e.sinCredito) return res.status(503).json({ error: e.message, sinCredito: true });
    res.status(500).json({ error: 'No se pudo armar: ' + (e && e.message ? e.message : 'error') });
  }
};
