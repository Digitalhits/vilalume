{
const $ = i => document.getElementById(i);
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Menu: ganha fundo depois da abertura.
const menu = () => $('menu').classList.toggle('cheio', scrollY > innerHeight * .6);
addEventListener('scroll', menu, {passive: true}); menu();

// Abertura: a mesma hora da ilha (Brasília). A pessoa pode espiar as outras.
// Cada pessoa e cada bichinho é uma figura solta: [esquerda, topo, largura em %, gente ou bichinho].
const LUGAR = {
  pc: [[9.22, 56.39, 10.89, 'g'], [27.6, 54.72, 12.08, 'g'], [42.55, 55.0, 14.22, 'g'], [63.12, 55.83, 10.31, 'g'], [75.62, 53.15, 20.94, 'g'], [16.67, 70.93, 8.12, 'p'], [36.61, 76.76, 7.03, 'p'], [56.88, 75.56, 7.4, 'p'], [75.05, 78.52, 7.92, 'p']],
  m: [[5.7, 53.89, 27.1, 'g'], [32.5, 53.39, 33.3, 'g'], [66.6, 52.28, 31.0, 'g'], [23.6, 65.22, 19.7, 'p'], [57.0, 68.89, 17.9, 'p']]};
const agora = () => new Date().toLocaleTimeString('pt-BR', {timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit'});
const empe = matchMedia('(max-aspect-ratio:1/1)'); let escolheu = false, ceu = '';
function mudarCeu(qual) {
  const nome = qual + (empe.matches ? '_m' : '');
  if (nome === ceu) return;
  ceu = nome;
  document.querySelectorAll('[data-ceu]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ceu === qual));
  let c = $('cena-' + nome);
  if (!c) {
    c = document.createElement('div'); c.id = 'cena-' + nome; c.className = 'cena';
    c.innerHTML = `<img class="fundo" src="img/${nome}.webp" alt="">`
      + [1, 3, 0].map((l, n) => `<img class="lan" src="img/ico/lanterna${l}.webp" alt="" style="left:${[3, 88, 47][n]}%;animation-delay:${-n * 7}s">`).join('')
      + LUGAR[empe.matches ? 'm' : 'pc'].map(([x, y, l, q], n) => `<img class="${q}" src="img/${nome}-${n}.webp" alt="" style="left:${x}%;top:${y}%;width:${l}%;animation-delay:${-n * 1.37}s">`).join('');
    $('cenario').append(c);
  }
  const mostra = () => { if (ceu === nome) [...$('cenario').children].forEach(x => x.classList.toggle('ve', x === c)); };
  Promise.all([...c.querySelectorAll('img')].map(i => i.decode().catch(() => {}))).then(mostra);
}
const ceuDaHora = () => { const h = parseInt(agora(), 10); return h >= 6 && h < 16 ? 'dia' : h >= 16 && h < 19 ? 'tarde' : 'noite'; };
function relogio() { $('hora').textContent = agora(); if (!escolheu) mudarCeu(ceuDaHora()); }
document.querySelectorAll('[data-ceu]').forEach(b => b.onclick = () => { escolheu = true; mudarCeu(b.dataset.ceu); });
empe.onchange = () => mudarCeu(document.querySelector('[data-ceu][aria-pressed=true]').dataset.ceu);
relogio(); setInterval(relogio, 5000);
// A vila acompanha o mouse bem de leve.
if (!parado && matchMedia('(hover:hover)').matches) $('inicio').addEventListener('pointermove', e => $('cenario').style.setProperty('--m', (e.clientX / innerWidth - .5).toFixed(3)), {passive: true});

// Varal de fotos
const FOTOS = [['cafe','Trabalhe na cafeteria','Prepare os pedidos e atenda no balcão do Café Cheirinho Bom.'],['horta','Cuide da sua roça','Plante milho, tomate, morango, cenoura e muito mais.'],['cozinha','Cozinhe sem queimar','São 45 receitas, com pratos brasileiros e algumas secretas.'],['pesca','Pesque na praia','Junte peixes e conchas pelo caminho.'],['museu','Complete o museu','Doe o que encontrar para o Museu da Vila.'],['bichinhos','Adote bichinhos','Coelhinho, gatinho, cachorrinho ou raposinha.']];
const fotos = $('fotos');
fotos.innerHTML = FOTOS.map(([i, t, d]) => `<figure><img class="pr" src="img/ico/prendedor.webp" alt=""><div><img src="img/${i}.webp" alt="" loading="lazy"><h3 class="tit">${t}</h3><p>${d}</p></div></figure>`).join('');
$('luzes').innerHTML = FOTOS.map(f => `<button aria-label="${f[1]}"><img src="img/ico/lanterna2.webp" alt=""></button>`).join('');
const cada = [...fotos.children], luzes = [...$('luzes').children]; let foto = 0;
const ir = n => { n = (n + cada.length) % cada.length; fotos.scrollTo({left: cada[n].offsetLeft + cada[n].offsetWidth / 2 - fotos.clientWidth / 2, behavior: parado ? 'auto' : 'smooth'}); };
function balancar() {
  const meio = fotos.scrollLeft + fotos.clientWidth / 2;
  let perto = 1e9;
  cada.forEach((f, n) => { const d = (f.offsetLeft + f.offsetWidth / 2 - meio) / f.offsetWidth; if (Math.abs(d) < perto) { perto = Math.abs(d); foto = n; }
    const c = Math.max(-1.4, Math.min(1.4, d)); f.style.transform = `rotate(${parado ? 0 : c * 4}deg) scale(${1 - Math.min(1, Math.abs(c)) * .14})`; });
  luzes.forEach((l, n) => l.setAttribute('aria-current', n === foto));
}
fotos.addEventListener('scroll', () => requestAnimationFrame(balancar), {passive: true}); addEventListener('resize', balancar); balancar();
$('antes').onclick = () => ir(foto - 1); $('depois').onclick = () => ir(foto + 1);
luzes.forEach((l, n) => l.onclick = () => ir(n));
fotos.onkeydown = e => { const n = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (n) { e.preventDefault(); ir(foto + n); } };

// Provador: 24 fotos de cada roupa em volta da personagem, numa folha só (6 por 4).
const LOOKS = [
  ['morango', 'Morango', '#f9c3d1', {boina_morango: 'Boina Morango', cabelo_chanel: 'Chanel Coral', conjunto_morango: 'Conjunto Morango', sandalia_laco: 'Sandália de Laço'}],
  ['marinheiro', 'Marinheiro', '#b9dcf8', {cabelo_topete: 'Topete Azul', oculos_redondo: 'Óculos Redondo', conjunto_marinheiro: 'Marinheiro', tenis_doce: 'Tênis Doce'}],
  ['coelhinho', 'Coelhinho', '#dccbf7', {cabelo_cachos: 'Cachos Rosa', oculos_coracao: 'Óculos Coração', casaco_coelhinho: 'Casaco Coelhinho', pantufa_coelhinho: 'Pantufa Coelhinho'}],
  ['girassol', 'Girassol', '#ffdf85', {chapeu_palha: 'Chapéu de Palha', conjunto_girassol: 'Macacão Girassol', sandalia_margarida: 'Sandália Margarida'}],
  ['petalas', 'Pétalas', '#b5e6d3', {cabelo_ondas: 'Ondas do Mar', asas_petala: 'Asas de Pétala', vestido_petalas: 'Vestido de Pétalas', mocassim_lua: 'Mocassim da Lua'}],
  ['luar', 'Luar', '#a99bea', {chapeu_constelacao: 'Chapéu Constelação', asas_luar: 'Asas do Luar', vestido_luar: 'Vestido do Luar', botinha_cometa: 'Botinha Cometa'}]];
const tela = $('boneca'), pincel = tela.getContext('2d'), folhas = {}; let look = -1, angulo = 0, puxando = null, mexeu = false, visto = false;
function pintar() {
  const f = folhas[LOOKS[look]?.[0]]; if (!f?.naturalWidth) return;
  const n = ((Math.round(angulo) % 24) + 24) % 24, l = f.naturalWidth / 6, a = f.naturalHeight / 4;
  pincel.clearRect(0, 0, tela.width, tela.height); pincel.drawImage(f, n % 6 * l, Math.floor(n / 6) * a, l, a, 0, 0, tela.width, tela.height);
}
function vestir(n) {
  look = n; const [id, , , pecas] = LOOKS[n];
  [...$('looks').children].forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  const p = Object.entries(pecas).map(([i, t]) => `<figure><img src="img/pecas/${i}.webp" alt="" loading="lazy"><span>${t}</span></figure>`);
  $('esq').innerHTML = p.slice(0, 2).join(''); $('dir').innerHTML = p.slice(2).join('');
  if (!folhas[id]) { folhas[id] = new Image(); folhas[id].onload = pintar; folhas[id].src = `img/looks/${id}.webp`; }
  pintar();
}
$('looks').innerHTML = LOOKS.map(l => `<button aria-label="${l[1]}" style="--c:${l[2]}"><img src="img/looks/${l[0]}-rosto.webp" alt="" loading="lazy"></button>`).join('');
[...$('looks').children].forEach((b, n) => b.onclick = () => vestir(n));
tela.onpointerdown = e => { mexeu = true; puxando = [e.clientX, angulo]; tela.setPointerCapture(e.pointerId); };
tela.onpointermove = e => { if (puxando) { angulo = puxando[1] + (e.clientX - puxando[0]) / tela.clientWidth * 26; pintar(); } };
tela.onpointerup = tela.onpointercancel = () => puxando = null;
tela.onkeydown = e => { const n = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (n) { e.preventDefault(); mexeu = true; angulo += n; pintar(); } };
new IntersectionObserver(v => { visto = v[0].isIntersecting; if (visto && look < 0) vestir(0); }, {rootMargin: '300px'}).observe($('provador'));
// Gira devagar até a primeira vez que a pessoa mexe.
if (!parado) setInterval(() => { if (visto && !mexeu) { angulo += 1; pintar(); } }, 190);

// Android desligado em config.js: o botão espera e as instruções somem.
if (window.VILALUME?.android === false) document.querySelectorAll('[data-baixar=android]').forEach(b => {
  b.removeAttribute('href'); b.removeAttribute('data-baixar'); b.setAttribute('aria-disabled', 'true'); b.classList.add('espera');
  const t = [...b.childNodes].find(n => n.nodeType === 3 && n.data.trim()) || b.querySelector('span').firstChild;
  t.data = 'Android'; b.querySelector('small').textContent = 'Em breve'; b.closest('section')?.querySelector('ol')?.remove();
});

// Versão e tamanhos vêm do mesmo lugar dos arquivos; se não vierem, fica o que está escrito na página.
fetch('/baixar/versao.json').then(r => r.ok ? r.json() : null).then(v => {
  if (!v) return;
  document.querySelectorAll('[data-ver]').forEach(e => { if (v.versao) e.textContent = v.versao; });
  document.querySelectorAll('[data-tam]').forEach(e => { const n = Number(v[e.dataset.tam]?.bytes); if (n) e.textContent = Math.round(n / 1048576) + ' MB'; });
}).catch(() => {});
}
