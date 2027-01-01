// A loja só mostra e pergunta. Preço, idade, limite, saldo e entrega são do servidor (servidor/modulos/lumas.lua e idade.lua).
{
const $ = i => document.getElementById(i);
const cfg = window.VILALUME;
const LIMITES = [0, 1000, 2000, 4000];
const NOMES = {asas_luar: 'Asas do Luar', asas_cristal_dourado: 'Asas de Cristal Dourado', capa_aurora: 'Capa da Aurora', cabelo_galaxia: 'Cabelo Galáxia', chapeu_constelacao: 'Chapéu Constelação', botinha_cometa: 'Botinha Cometa', oculos_luar: 'Óculos do Luar', vestido_luar: 'Vestido do Luar'};
const FUNDOS = {oculos_luar: '#dcd6fa', vestido_luar: '#dcd6fa', asas_luar: '#e6e2ff', asas_cristal_dourado: '#ece2fc', capa_aurora: '#e3f6ea', cabelo_galaxia: '#ffe4ee', chapeu_constelacao: '#fff6cf', botinha_cometa: '#e2effd'};
const FRASES = {rede: 'A vila não respondeu. Tente de novo daqui a pouco.', entrar: 'Entre de novo na sua conta.', errado: 'Usuário ou senha não conferem.', calma: 'Espere um minutinho e tente de novo.', fechada: 'A compra de Lumas ainda não abriu.', senha: 'A senha do responsável não confere.', trava: 'Muitas senhas erradas. Espere uma hora e tente de novo.', limite: 'Esta compra passa do limite do mês que o responsável escolheu.', bloqueada: 'As compras desta conta estão bloqueadas.', data: 'Confira o mês e o ano.', ja_disse: 'A idade desta conta já foi respondida.', aceito: 'Falta marcar que você é o responsável.', responsavel_menor: 'Quem autoriza precisa ter 18 anos ou mais.', senha_fraca: 'Escolha 6 números que não sejam fáceis, como 111111 ou 123456.', pagamento: 'O pagamento não respondeu agora. Nada foi cobrado; tente de novo daqui a pouco.'};
const frase = e => FRASES[e] || 'Não deu certo agora. Tente de novo daqui a pouco.';
const reais = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');
const limpo = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const lista = v => Array.isArray(v) ? v : [];

// Cópia de lumas.lua, para quem ainda não entrou. Depois de entrar, vale o que o servidor mandar.
let loja = {passes: [{id: 'passe_lua', passe: 'lua', nome: 'Passe Lua', centavos: 990, lumas: 300, dias: 30}, {id: 'passe_plus', passe: 'plus', nome: 'Passe Lua Plus', centavos: 1990, lumas: 700, dias: 30}],
  pacotes: [{id: 'lumas_100', nome: '100 Lumas', centavos: 490, lumas: 100}, {id: 'lumas_250', nome: '250 Lumas', centavos: 990, lumas: 250}, {id: 'lumas_550', nome: '550 Lumas', centavos: 1990, lumas: 550}],
  pecas: [{id: 'asas_luar', lumas: 500}, {id: 'asas_cristal_dourado', lumas: 500}, {id: 'capa_aurora', lumas: 250}, {id: 'cabelo_galaxia', lumas: 150}, {id: 'chapeu_constelacao', lumas: 80}, {id: 'botinha_cometa', lumas: 80}], no_lugar: {acessorio: 80, roupa: 250}};
let presente = {acessorio: 'oculos_luar', roupa: 'vestido_luar'};
let eu = null;      // o que lumas_ver devolveu
let espera = 0;     // número da espera de pagamento que vale agora

// Só dura enquanto a aba está aberta. A senha nunca é guardada.
const guardado = {ler: k => { try { return JSON.parse(sessionStorage.getItem('vilalume_' + k)); } catch { return null; } },
  por: (k, v) => { try { v == null ? sessionStorage.removeItem('vilalume_' + k) : sessionStorage.setItem('vilalume_' + k, JSON.stringify(v)); } catch {} }};
let sessao = guardado.ler('sessao');

// Conversa com o servidor. window.VILALUME.falso existe só na prévia.
async function mandar(caminho, corpo, auth, prazo) {
  const r = await fetch(cfg.servidor + caminho, {method: 'POST', headers: {Authorization: auth, 'Content-Type': 'application/json'}, body: JSON.stringify(corpo), signal: AbortSignal.timeout(prazo)});
  if (!r.ok) throw Object.assign(new Error('http'), {codigo: r.status});
  return r.json();
}
async function entrar(usuario, senha) {
  usuario = usuario.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(usuario) || senha.length < 8) return 'errado';
  if (cfg.falso) { sessao = {usuario}; return ''; }
  try {
    const v = await mandar('/v2/account/authenticate/email?create=false', {email: usuario + '@conta.vilalume.invalid', password: senha}, 'Basic ' + btoa(cfg.chave + ':'), 100000);
    sessao = {usuario, token: v.token};
    guardado.por('sessao', sessao);
    return '';
  } catch (e) { return [400, 401, 403, 404].includes(e.codigo) ? 'errado' : e.codigo === 429 ? 'calma' : 'rede'; }
}
async function pedir(nome, dados = {}) {
  if (cfg.falso) return cfg.falso(nome, dados);
  if (!sessao) return {erro: 'entrar'};
  try { return JSON.parse((await mandar('/v2/rpc/' + nome, JSON.stringify(dados), 'Bearer ' + sessao.token, 40000)).payload); }
  catch (e) { if (e.codigo === 401) { sair(); return {erro: 'entrar'}; } return {erro: 'rede'}; }
}
function sair() { sessao = eu = null; espera++; guardado.por('sessao'); guardado.por('pedido'); mostrar(); }
function receber(v) { if (v.erro) return v.erro; eu = v; if (v.loja) { loja = v.loja; presente = v.presente || {}; } mostrar(); return ''; }
const ver = async () => { const v = await pedir('lumas_ver'); if (!v.erro) v.modoAgora = v.modo; return receber(v); };

// Desenho
const luma = '<img src="img/ico/luma.webp" alt="">';
const pecaImg = id => `<div><img src="img/pecas/${NOMES[id] ? id : 'asas_luar'}.webp" alt="" style="background:${FUNDOS[id] || '#eee'}">${limpo(NOMES[id] || 'Peça do mês')}</div>`;
let modo = 'fechada';
function mostrar() {
  if (eu?.modo) modo = eu.modo;
  const aberta = cfg.conta && (sessao ? modo !== 'fechada' : cfg.aberta === true);
  const botao = (p, t) => `<button class="b" data-comprar="${limpo(p.id)}" ${aberta ? '' : 'disabled'}>${aberta ? t : 'Em breve'}</button>`;
  $('aviso').textContent = aberta ? '' : 'A loja abre em breve. Por enquanto, nada está à venda.';
  $('passes').innerHTML = lista(loja.passes).map(p => { const plus = p.passe === 'plus', meu = eu?.passe === p.passe;
    return `<article class="passe ${plus ? 'plus' : ''}"><header><img src="img/ico/selo_${plus ? 'plus' : 'lua'}.webp" alt=""><h4>${limpo(p.nome)}</h4><span class="preco">${reais(p.centavos)}</span></header>
    <p>Vale ${Number(p.dias)} dias. Não renova sozinho.</p>
    <div class="ganha"><div><img class="l" src="img/ico/lumas${Number(p.lumas) >= 500 ? 550 : 250}.webp" alt="">${Number(p.lumas)} Lumas</div>${(plus ? ['acessorio', 'roupa'] : ['acessorio']).filter(q => presente[q]).map(q => pecaImg(presente[q])).join('')}</div>
    <ul><li>${Number(p.lumas)} Lumas, todas de uma vez</li>${presente.acessorio ? `<li>${plus ? 'As duas peças do mês, só para quem tem o passe' : 'A peça do mês, só para quem tem um passe'}</li>` : ''}${plus ? '<li>Passe Estrela da vila já aberto</li><li>Lua dourada em cima do seu nome</li>' : '<li>Luazinha em cima do seu nome</li>'}</ul>${botao(p, meu ? `Mais ${Number(p.dias)} dias` : 'Quero este')}</article>`; }).join('');
  $('pacotes').innerHTML = lista(loja.pacotes).map(p => `<div><img src="img/ico/${Number(p.lumas) >= 500 ? 'lumas550' : Number(p.lumas) >= 200 ? 'lumas250' : 'lumas100'}.webp" alt=""><b>${limpo(p.nome)}</b><span class="preco">${reais(p.centavos)}</span>${botao(p, 'Comprar')}</div>`).join('');
  $('pecas').innerHTML = lista(loja.pecas).filter(p => NOMES[p.id]).map(p => `<div>${pecaImg(p.id)}<span>${luma}${Number(p.lumas)}</span></div>`).join('');
  $('conta').hidden = !cfg.conta;
  $('conta').innerHTML = eu ? `${luma}${Number(eu.saldo)}` : 'Entrar';
  $('conta').setAttribute('aria-label', eu ? `Minha conta, ${Number(eu.saldo)} Lumas` : 'Entrar na conta');
  $('minha').hidden = !eu;
  if (eu) {
    const dias = Math.max(1, Math.ceil((eu.ate - eu.agora) / 86400));
    const passe = lista(loja.passes).find(p => p.passe === eu.passe);
    $('minha').innerHTML = `<b>${limpo(sessao?.usuario || '')}</b><span class="sal">${luma}${Number(eu.saldo)} Lumas</span><span>${passe ? `${limpo(passe.nome)}, ${dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`}` : 'Sem passe'}</span>${eu.responsavel ? '<button data-resp>Área do responsável</button>' : ''}<button data-sair>Sair</button>`;
  }
}

// Perguntas. fazer() devolve '' quando deu certo ou o motivo; depois() abre a próxima.
const CAMPOS = {
  usuario: '<label>Usuário<input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></label>',
  chave: '<label>Senha<input name="chave" type="password" autocomplete="current-password" maxlength="72" required></label>',
  nascimento: '<div class="dois"><label>Mês em que nasceu<select name="mes" required><option value=""></option>' + ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'].map((m, i) => `<option value="${i + 1}">${m}</option>`).join('') + '</select></label><label>Ano, com 4 números<input name="ano" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required></label></div>',
  senha: '<label>Senha do responsável, 6 números<input name="senha" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" required></label>',
  repete: '<label>A mesma senha<input name="repete" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" required></label>',
  aceito: '<label class="ck"><input type="checkbox" name="aceito"><span>Tenho 18 anos ou mais e sou mãe, pai ou responsável legal por quem joga.</span></label>'};
const campoLimite = () => `<label>Quanto pode gastar por mês, no máximo<select name="limite">${LIMITES.map(v => `<option value="${v}" ${v === (eu?.responsavel?.limite ?? 2000) ? 'selected' : ''}>${v ? reais(v) : 'Não comprar'}</option>`).join('')}</select></label>`;
const janela = $('janela');
let livre = true;
janela.addEventListener('cancel', e => { if (!livre) e.preventDefault(); });
function perguntar({titulo, linhas = [], campos = [], sim, fazer = async () => '', depois, nao = 'Agora não', meio = ''}) {
  livre = true;
  janela.innerHTML = `<form novalidate><h2 id="titulo">${limpo(titulo)}</h2>${linhas.map(l => `<p>${limpo(l)}</p>`).join('')}${campos.map(c => c === 'limite' ? campoLimite() : CAMPOS[c]).join('')}${meio}<p class="errado" role="alert" hidden></p><div class="dois"><button type="button" class="fraco">${limpo(nao)}</button>${sim ? `<button class="b">${limpo(sim)}</button>` : ''}</div></form>`;
  const f = janela.firstElementChild, ruim = f.querySelector('.errado'), vai = f.querySelector('.dois:last-child .b'), volta = f.querySelector('.fraco');
  volta.onclick = () => janela.close();
  f.onsubmit = async e => {
    e.preventDefault();
    if (!livre || !vai) return;
    if (!f.reportValidity()) return;
    const d = Object.fromEntries(new FormData(f));
    livre = false; vai.disabled = volta.disabled = true; vai.textContent = 'Um instante...'; ruim.hidden = true;
    const demora = setTimeout(() => { ruim.hidden = false; ruim.textContent = 'A vila está acordando. Pode levar até 1 minuto.'; }, 6000);
    let erro; try { erro = await fazer(d); } catch { erro = 'rede'; }
    clearTimeout(demora);
    livre = true;
    if (!f.isConnected) return;
    if (!erro) { janela.close(); depois?.(d); return; }
    if (erro === 'entrar') { janela.close(); pedirConta(); return; }
    ruim.hidden = false; ruim.textContent = erro.includes(' ') ? erro : frase(erro); vai.disabled = volta.disabled = false; vai.textContent = sim;
  };
  if (!janela.open) janela.showModal();
  f.querySelector('input,select')?.focus();
}
const simples = (nome, dados) => pedir(nome, dados).then(receber);
const nascer = d => ({mes: Number(d.mes), ano: Number(d.ano)});

function pedirConta(depois) {
  perguntar({titulo: 'Entre na sua conta', linhas: ['Use o mesmo usuário e senha do jogo. Ainda não tem? Crie a conta ao abrir o jogo.'], campos: ['usuario', 'chave'], sim: 'Entrar',
    fazer: async d => await entrar(d.usuario, d.chave) || await ver(), depois});
}
function comprar(id) {
  const p = [...lista(loja.passes), ...lista(loja.pacotes)].find(x => x.id === id);
  if (!p) return;
  const denovo = () => comprar(id);
  if (!eu) return pedirConta(denovo);
  if (modo === 'fechada') return perguntar({titulo: 'A loja abre em breve', linhas: ['Por enquanto, nada está à venda.'], nao: 'Fechar'});
  // A pergunta é neutra de propósito: não diz qual resposta libera a compra.
  if (!eu.idade) return perguntar({titulo: 'Quando você nasceu?', linhas: ['Perguntamos uma vez só, antes da primeira compra.', 'Guardamos só o que precisa para saber quem compra com um responsável.'], campos: ['nascimento'], sim: 'Continuar', fazer: d => simples('lumas_idade', nascer(d)), depois: denovo});
  const menor = eu.idade === 'menor';
  if (menor && !eu.responsavel) return perguntar({titulo: 'Chame quem cuida de você', linhas: ['Para comprar, a mãe, o pai ou outro responsável precisa autorizar.', 'A partir daqui, quem responde é o responsável.'], sim: 'O responsável está aqui',
    depois: () => perguntar({titulo: 'Autorização do responsável', linhas: ['Cada compra vai pedir a senha que você criar aqui. Não conte a senha para a criança.'], campos: ['nascimento', 'senha', 'repete', 'limite', 'aceito'], sim: 'Autorizar',
      fazer: async d => d.senha !== d.repete ? 'As duas senhas estão diferentes.' : simples('lumas_responsavel', {acao: 'criar', ...nascer(d), senha: d.senha, limite: Number(d.limite), aceito: d.aceito === 'on'}), depois: denovo})});
  const linhas = [`Conta: ${sessao.usuario}. Você recebe ${p.lumas} Lumas.`];
  if (p.passe) {
    linhas.push(`O passe vale ${p.dias} dias e não renova sozinho.`);
    for (const q of p.passe === 'plus' ? ['acessorio', 'roupa'] : ['acessorio'])
      if (!presente[q] || lista(eu.pecas).includes(presente[q])) linhas.push(`No lugar ${q === 'roupa' ? 'da roupa' : 'do acessório'} vão ${loja.no_lugar[q]} Lumas a mais.`);
  }
  if (menor) linhas.push('O responsável precisa pôr a senha para esta compra.');
  let volta;
  perguntar({titulo: `${p.nome} por ${reais(p.centavos)}?`, linhas, campos: menor ? ['senha'] : [], sim: 'Ir para o pagamento',
    fazer: async d => {
      volta = await pedir('lumas_pedir', {produto: p.id, senha: d.senha});
      if (volta.erro) return volta.erro;
      if (/^https:\/\//.test(volta.link || '')) return '';
      volta.link = null;
      return simples('lumas_pagar_teste', {pedido: volta.pedido}); // só o servidor de teste aceita
    }, depois: () => volta.link ? esperar({pedido: volta.pedido, link: volta.link}) : caiu()});
}
const caiu = () => perguntar({titulo: 'Pronto!', linhas: ['As Lumas já estão na sua conta.', 'Se o jogo estiver aberto, feche e abra de novo para vê-las.'], nao: 'Fechar'});

// A página do Mercado Pago abre pelo clique da pessoa; aqui só perguntamos ao servidor se o pagamento caiu.
async function esperar(c) {
  guardado.por('pedido', c);
  const esta = ++espera;
  perguntar({titulo: 'Falta só pagar', linhas: ['A página do Mercado Pago abre em outra aba, com Pix ou cartão.', 'Quando o pagamento cair, as Lumas chegam sozinhas. Você pode fechar esta janela.'], nao: 'Fechar',
    meio: `<a class="b" target="_blank" rel="noopener noreferrer" href="${limpo(c.link)}">Abrir o pagamento</a>`});
  for (let vez = 0; vez < 600; vez++) {
    await new Promise(r => setTimeout(r, vez < 150 ? 4000 : 12000));
    if (esta !== espera) return;
    const v = await pedir('lumas_conferir', {pedido: c.pedido});
    if (esta !== espera) return;
    if (v.erro || v.estado === 'aberto') continue;
    guardado.por('pedido'); receber(v);
    if (v.estado === 'pago') caiu();
    return;
  }
}
function responsavel() {
  let senha;
  perguntar({titulo: 'Área do responsável', linhas: ['Aqui você vê o gasto do mês e muda o limite.'], campos: ['senha'], sim: 'Entrar',
    fazer: d => { senha = d.senha; return simples('lumas_responsavel', {acao: 'entrar', senha}); },
    depois: () => perguntar({titulo: 'Limite do mês', linhas: [`Neste mês: ${reais(eu.responsavel.gasto)} de ${reais(eu.responsavel.limite)}.`, 'Escolher “Não comprar” para as compras na hora. As Lumas que já existem continuam na conta.'], campos: ['limite'], sim: 'Guardar',
      fazer: d => simples('lumas_responsavel', {acao: 'mudar', senha, limite: Number(d.limite)})})});
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.comprar) comprar(b.dataset.comprar);
  else if ('sair' in b.dataset) sair();
  else if ('resp' in b.dataset) responsavel();
  else if (b.id === 'conta') eu ? $('loja').scrollIntoView() : pedirConta(() => $('loja').scrollIntoView());
});
mostrar();
if (cfg.conta && sessao) ver().then(erro => { const c = guardado.ler('pedido'); if (!erro && c?.pedido && /^https:\/\//.test(c.link)) esperar(c); });
}
