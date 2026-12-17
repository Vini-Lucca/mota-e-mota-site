// Área da equipe: PROTÓTIPO.
// Os dados ficam no localStorage, ou seja, só neste navegador.
// Na versão real, carregar() e salvar() passam a falar com um servidor com login.

const CHAVE = "mota-prototipo-v1";
const EQUIPE = ["Ana", "Bruna", "Carlos"]; // nomes fictícios
const PASTAS = ["Recebidos do cliente", "Fiscal", "Contábil", "Folha", "Imposto de renda", "Societário"];
const CANAIS = ["Geral", "Fiscal", "Folha"];
const STATUS = ["A fazer", "Em andamento", "Entregue"];

const $ = (s) => document.querySelector(s);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Cria um elemento. Textos entram como texto puro, nunca como HTML (evita injeção de código).
function el(tag, props = {}, ...filhos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...filhos);
  return e;
}

/* ---------- Datas ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const emDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const curta = (s) => s.slice(8, 10) + "/" + s.slice(5, 7);
const hora = (ms) => new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/* ---------- Dados ---------- */
function exemplo() {
  const ano = String(new Date().getFullYear()), mes = emDias(0).slice(0, 7), agora = Date.now(), h = 3600e3;
  const entrega = (cliente, tarefa, dias, resp, status) => ({ id: novoId(), cliente, tarefa, prazo: emDias(dias), resp, status });
  const arquivo = (cliente, pasta, nome, quem, horas) => ({ id: novoId(), cliente, ano, pasta, nome: padronizar(nome, cliente, pasta, mes), quem, quando: agora - horas * h });
  return {
    usuario: EQUIPE[0],
    clientes: ["Cliente Exemplo", "Mercado Modelo", "Padaria Fictícia"],
    entregas: [
      entrega("Padaria Fictícia", "Cobrar extrato bancário", -2, "Ana", "A fazer"),
      entrega("Mercado Modelo", "Fechar folha do mês", 1, "Bruna", "Em andamento"),
      entrega("Padaria Fictícia", "Lançar notas de entrada", 3, "Ana", "Em andamento"),
      entrega("Cliente Exemplo", "Enviar guia do MEI", 5, "Carlos", "A fazer"),
      entrega("Mercado Modelo", "Conferir notas de saída", 10, "Bruna", "A fazer"),
      entrega("Cliente Exemplo", "Atualizar cadastro", -1, "Carlos", "Entregue"),
    ],
    arquivos: [
      arquivo("Padaria Fictícia", "Fiscal", "notas de entrada.pdf", "Ana", 3),
      arquivo("Mercado Modelo", "Folha", "ponto.xlsx", "Bruna", 20),
      arquivo("Cliente Exemplo", "Recebidos do cliente", "comprovante.pdf", "Carlos", 49),
      arquivo("Padaria Fictícia", "Recebidos do cliente", "extrato banco.pdf", "Ana", 74),
    ],
    mensagens: [
      { canal: "Geral", quem: "Bruna", texto: "Bom dia! O ponto do Mercado Modelo já está na pasta Folha.", quando: agora - 20 * h },
      { canal: "Geral", quem: "Ana", texto: "Obrigada! Vou cobrar o extrato da padaria hoje.", quando: agora - 19 * h },
      { canal: "Fiscal", quem: "Ana", texto: "Notas de entrada da padaria já estão na pasta.", quando: agora - 3 * h },
    ],
  };
}
function carregar() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) || exemplo(); } catch { return exemplo(); }
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch { recado("Não foi possível salvar neste navegador."); }
  desenhar();
}

// "Notas de Entrada.pdf" vira "2026-12_padaria-ficticia_fiscal_notas-de-entrada.pdf"
function padronizar(nome, cliente, pasta, mes) {
  const limpo = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const ponto = nome.lastIndexOf(".");
  const base = ponto > 0 ? nome.slice(0, ponto) : nome, ext = ponto > 0 ? nome.slice(ponto).toLowerCase() : "";
  return [mes, limpo(cliente), limpo(pasta), limpo(base) || "arquivo"].join("_") + ext;
}

let dados = carregar();
const anoAtual = String(new Date().getFullYear());
const aqui = { cliente: dados.clientes[0], ano: anoAtual, pasta: PASTAS[0], canal: CANAIS[0] };

/* ---------- Painel ---------- */
function desenharPainel() {
  const hoje = emDias(0), semana = emDias(7);
  const abertas = dados.entregas.filter((e) => e.status !== "Entregue").sort((a, b) => a.prazo.localeCompare(b.prazo));
  const grupos = [
    ["Atrasadas", abertas.filter((e) => e.prazo < hoje), "atrasadas"],
    ["Próximos 7 dias", abertas.filter((e) => e.prazo >= hoje && e.prazo <= semana), ""],
    ["Mais para frente", abertas.filter((e) => e.prazo > semana), ""],
    ["Entregues", dados.entregas.filter((e) => e.status === "Entregue"), ""],
  ];
  const a = grupos[0][1].length, s = grupos[1][1].length;
  const partes = [];
  if (a) partes.push(a === 1 ? "1 entrega atrasada" : `${a} entregas atrasadas`);
  if (s) partes.push(s === 1 ? "1 vence em 7 dias" : `${s} vencem em 7 dias`);
  $("#resumo").textContent = partes.join(" e ") || "Nada vencendo nos próximos 7 dias";

  $("#entregas").replaceChildren(...grupos.filter((g) => g[1].length).map(([titulo, itens, classe]) =>
    el("div", { className: "grupo " + classe }, el("h2", { textContent: titulo }), ...itens.map((e) => {
      const sel = el("select", { ariaLabel: `Situação de ${e.tarefa}, ${e.cliente}` }, ...STATUS.map((x) => el("option", { textContent: x, selected: x === e.status })));
      sel.onchange = () => { e.status = sel.value; salvar(); };
      return el("div", { className: "entrega" }, el("time", { dateTime: e.prazo, textContent: curta(e.prazo) }),
        el("span", {}, e.tarefa, el("span", { textContent: e.cliente })), el("span", { className: "resp", textContent: e.resp }), sel);
    }))));

  const porPessoa = EQUIPE.map((p) => [p, abertas.filter((e) => e.resp === p).length]);
  const maior = Math.max(1, ...porPessoa.map((p) => p[1]));
  $("#carga").replaceChildren(...porPessoa.map(([p, n]) => {
    const barra = el("i"); barra.style.width = (n / maior) * 100 + "%";
    return el("li", {}, el("div", {}, el("span", { textContent: p }), el("span", { textContent: n })), barra);
  }));

  const ultimos = [...dados.arquivos].sort((x, y) => y.quando - x.quando).slice(0, 4);
  $("#recentes").replaceChildren(...(ultimos.length ? ultimos.map((f) => el("li", {}, botaoArquivo(f), el("span", { textContent: `${f.quem}, ${hora(f.quando)}` })))
    : [el("li", { textContent: "Nenhum arquivo ainda." })]));
}
function botaoArquivo(f) {
  return el("button", { type: "button", className: "ligacao", textContent: f.nome, onclick: () => {
    Object.assign(aqui, { cliente: f.cliente, ano: f.ano, pasta: f.pasta });
    $("#busca").value = "";
    location.hash = "pastas"; desenhar();
  } });
}

/* ---------- Pastas ---------- */
function coluna(alvo, opcoes, campo, contar) {
  $(alvo).replaceChildren(...opcoes.map((o) => {
    const n = contar(o);
    const b = el("button", { type: "button", className: "item", ariaPressed: String(aqui[campo] === o), onclick: () => { aqui[campo] = o; desenharPastas(); } }, o);
    if (n) b.append(el("small", { textContent: n, title: n === 1 ? "1 arquivo" : `${n} arquivos` }));
    return el("li", {}, b);
  }));
}
function linhaArquivo(f, mostrarLocal) {
  const onde = mostrarLocal ? `${f.cliente} / ${f.ano} / ${f.pasta}. ` : "";
  return el("li", { className: "linha-arquivo" },
    mostrarLocal ? botaoArquivo(f) : el("strong", { textContent: f.nome }),
    el("div", {}, el("span", { textContent: `${onde}${f.quem}, ${hora(f.quando)} ` }),
      el("button", { type: "button", className: "ligacao", textContent: "Mover", ariaLabel: "Mover " + f.nome, onclick: () => mover(f) }), " ",
      el("button", { type: "button", className: "ligacao", textContent: "Excluir", ariaLabel: "Excluir " + f.nome, onclick: () => excluir(f) })));
}
function desenharPastas() {
  const { cliente, ano, pasta } = aqui, A = dados.arquivos;
  const anos = [0, 1, 2].map((n) => String(anoAtual - n));
  coluna("#col-cliente", dados.clientes, "cliente", (c) => A.filter((f) => f.cliente === c).length);
  coluna("#col-ano", anos, "ano", (x) => A.filter((f) => f.cliente === cliente && f.ano === x).length);
  coluna("#col-pasta", PASTAS, "pasta", (p) => A.filter((f) => f.cliente === cliente && f.ano === ano && f.pasta === p).length);
  $("#caminho").textContent = `${cliente} / ${ano} / ${pasta}`;
  const lista = A.filter((f) => f.cliente === cliente && f.ano === ano && f.pasta === pasta).sort((x, y) => y.quando - x.quando);
  $("#lista-arquivos").replaceChildren(...(lista.length ? lista.map((f) => linhaArquivo(f)) : [el("li", { className: "vazio", textContent: "Pasta vazia. Adicione o primeiro arquivo." })]));

  const simples = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = simples($("#busca").value.trim());
  $("#resultado").hidden = !q; $("#navegador").hidden = !!q;
  if (q) {
    const achados = A.filter((f) => simples(`${f.nome} ${f.cliente} ${f.pasta}`).includes(q));
    $("#resultado").replaceChildren(el("ul", {}, ...(achados.length ? achados.map((f) => linhaArquivo(f, true)) : [el("li", { className: "vazio", textContent: "Nada encontrado. Tente só uma parte do nome." })])));
  }
}
function adicionar(arquivos) {
  if (!arquivos.length) return;
  const { cliente, ano, pasta } = aqui;
  const mes = ano + "-" + emDias(0).slice(5, 7);
  for (const f of arquivos) {
    // O protótipo guarda só o NOME, nunca o conteúdo. Nome repetido ganha um número.
    let nome = padronizar(f.name, cliente, pasta, mes), n = 2;
    const original = nome;
    while (dados.arquivos.some((x) => x.nome === nome)) { nome = original.replace(/(\.[^.]*)?$/, (ext) => `-${n}${ext}`); n++; }
    dados.arquivos.push({ id: novoId(), cliente, ano, pasta, nome, quem: dados.usuario, quando: Date.now() });
  }
  salvar();
  recado(`${arquivos.length === 1 ? "Arquivo registrado" : arquivos.length + " arquivos registrados"} em ${pasta}. No protótipo, só o nome é guardado.`);
}
function excluir(f) {
  dados.arquivos = dados.arquivos.filter((x) => x.id !== f.id);
  salvar();
  recado("Arquivo excluído.", "Desfazer", () => { dados.arquivos.push(f); salvar(); });
}
function mover(f) {
  janela("Mover arquivo", "Mover", [["cliente", "Cliente", dados.clientes, f.cliente], ["pasta", "Pasta", PASTAS, f.pasta]], (v) => {
    // Troca também o cliente e a pasta dentro do nome, para o padrão continuar valendo.
    const resto = f.nome.split("_").slice(3).join("_");
    f.nome = padronizar(resto, v.cliente, v.pasta, f.nome.slice(0, 7));
    Object.assign(f, v); salvar(); recado(`Movido para ${v.cliente} / ${f.ano} / ${v.pasta}.`);
  });
}

/* ---------- Conversas ---------- */
function desenharChat() {
  $("#canais").replaceChildren(...CANAIS.map((c) => el("li", {}, el("button", { type: "button", className: "item", textContent: c, ariaPressed: String(c === aqui.canal), onclick: () => { aqui.canal = c; desenharChat(); } }))));
  $("#texto").placeholder = "Mensagem para " + aqui.canal;
  const lista = dados.mensagens.filter((m) => m.canal === aqui.canal);
  $("#mensagens").replaceChildren(...(lista.length ? lista.map((m) => el("li", { className: m.quem === dados.usuario ? "minha" : "" }, el("small", { textContent: `${m.quem}, ${hora(m.quando)}` }), el("p", { textContent: m.texto })))
    : [el("li", { className: "vazio", textContent: "Ninguém escreveu aqui ainda. Mande a primeira mensagem." })]));
  $("#mensagens").scrollTop = 1e9;
}
$("#escrever").onsubmit = (ev) => {
  ev.preventDefault();
  const texto = $("#texto").value.trim();
  if (!texto) return;
  dados.mensagens.push({ canal: aqui.canal, quem: dados.usuario, texto, quando: Date.now() });
  $("#texto").value = ""; salvar();
};

/* ---------- Janela de formulário e recados ---------- */
// campos: [chave, rótulo, opções (lista) ou tipo do input, valor inicial]
function janela(titulo, acao, campos, pronto, explicacao) {
  const d = $("#janela"), form = d.querySelector("form");
  const entradas = campos.map(([k, rotulo, tipo, valor]) => {
    const i = Array.isArray(tipo) ? el("select", {}, ...tipo.map((o) => el("option", { textContent: o, selected: o === valor }))) : el("input", { type: tipo, value: valor || "", required: true, maxLength: 80 });
    i.name = k;
    return el("label", {}, rotulo, i);
  });
  form.replaceChildren(el("h2", { textContent: titulo }), ...(explicacao ? [el("p", { textContent: explicacao })] : []), ...entradas,
    el("div", { className: "fim" }, el("button", { type: "button", className: "ligacao", textContent: "Cancelar", onclick: () => d.close() }), el("button", { className: "botao", textContent: acao })));
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, x.trim()]));
    if (Object.values(v).some((x) => !x)) return;
    d.close(); pronto(v);
  };
  d.showModal();
}
let relogio;
function recado(texto, acao, fazer) {
  const r = $("#recado");
  r.replaceChildren(texto);
  if (acao) r.append(el("button", { type: "button", className: "ligacao", textContent: acao, onclick: () => { r.hidden = true; fazer(); } }));
  r.hidden = false;
  clearTimeout(relogio); relogio = setTimeout(() => (r.hidden = true), 6000);
}

$("#nova-entrega").onclick = () => janela("Nova entrega", "Criar entrega",
  [["tarefa", "O que precisa ser feito", "text"], ["cliente", "Cliente", dados.clientes], ["prazo", "Prazo", "date", emDias(0)], ["resp", "Responsável", EQUIPE, dados.usuario]],
  (v) => { dados.entregas.push({ id: novoId(), status: "A fazer", ...v }); salvar(); recado("Entrega criada."); });

$("#novo-cliente").onclick = () => janela("Novo cliente", "Criar cliente", [["nome", "Nome do cliente", "text"]], ({ nome }) => {
  if (dados.clientes.some((c) => c.toLowerCase() === nome.toLowerCase())) return recado("Já existe um cliente com esse nome.");
  dados.clientes.push(nome); dados.clientes.sort((a, b) => a.localeCompare(b, "pt-BR"));
  aqui.cliente = nome; salvar(); recado(`${nome} criado com as ${PASTAS.length} pastas padrão.`);
}, "As pastas padrão de cada ano são criadas junto.");

/* ---------- Navegação e eventos ---------- */
function desenhar() {
  const tela = ["painel", "pastas", "conversas"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "painel";
  for (const s of document.querySelectorAll("main>section")) s.hidden = s.id !== tela;
  for (const a of document.querySelectorAll(".lateral nav a")) a.hash === "#" + tela ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  $("#usuario").replaceChildren(...EQUIPE.map((p) => el("option", { textContent: p, selected: p === dados.usuario })));
  desenharPainel(); desenharPastas(); desenharChat();
}
addEventListener("hashchange", () => { desenhar(); scrollTo(0, 0); });
// Outra aba do mesmo navegador mudou os dados: atualiza esta (cada aba mantém sua pessoa).
addEventListener("storage", (ev) => { if (ev.key === CHAVE) { const eu = dados.usuario; dados = carregar(); dados.usuario = eu; desenhar(); } });
$("#usuario").onchange = (ev) => { dados.usuario = ev.target.value; salvar(); };
$("#busca").oninput = desenharPastas;
$("#arquivo").onchange = (ev) => { adicionar([...ev.target.files]); ev.target.value = ""; };
$("#reiniciar").onclick = () => { const antes = dados; dados = exemplo(); aqui.cliente = dados.clientes[0]; salvar(); recado("Exemplo restaurado.", "Desfazer", () => { dados = antes; salvar(); }); };
const solte = $("#solte");
solte.ondragover = (ev) => { ev.preventDefault(); solte.classList.add("sobre"); };
solte.ondragleave = () => solte.classList.remove("sobre");
solte.ondrop = (ev) => { ev.preventDefault(); solte.classList.remove("sobre"); adicionar([...ev.dataTransfer.files]); };

desenhar();
