// Lista de documentos do imposto de renda (página para clientes).
// Para mudar a lista, edite só este bloco: [nome, detalhe].
const WHATSAPP = "5538999974923";
const GRUPOS = [
  ["Para todo mundo", [
    ["Documentos pessoais", "RG, CPF, comprovante de residência e dados bancários"],
    ["Informe de rendimentos do trabalho", "Quem entrega é a empresa"],
    ["Informes do banco e das aplicações", "Baixe no aplicativo do seu banco"],
  ]],
  ["Se você tem dependentes", [
    ["CPF de cada dependente", "Obrigatório para todos, inclusive crianças"],
  ]],
  ["Gastos do ano", [
    ["Despesas médicas", "Nota ou recibo com nome e CPF ou CNPJ de quem atendeu"],
    ["Plano de saúde", "Comprovante dos pagamentos"],
    ["Despesas com ensino", "Comprovantes de escola ou faculdade"],
    ["Previdência privada", "Extrato com os valores investidos"],
  ]],
  ["Bens e outras rendas", [
    ["Imóveis e veículos", "Inclusive os financiados"],
    ["Aluguéis recebidos", "Recibos, se você aluga um imóvel seu"],
    ["Doações", "Recibos do que você doou ou recebeu"],
    ["Contrato social", "Se você é sócio de alguma empresa"],
    ["Consórcios", "Contemplados ou não"],
    ["Extrato do carnê-leão", "Se você é autônomo"],
  ]],
];

const form = document.querySelector("#lista-ir");
for (const [titulo, itens] of GRUPOS) {
  const grupo = document.createElement("fieldset");
  const legenda = document.createElement("legend");
  legenda.textContent = titulo;
  grupo.append(legenda);
  for (const [nome, detalhe] of itens) {
    const label = document.createElement("label");
    const caixa = Object.assign(document.createElement("input"), { type: "checkbox", value: nome });
    const texto = document.createElement("span");
    const menor = document.createElement("small");
    menor.textContent = detalhe;
    texto.append(nome, menor);
    label.append(caixa, texto);
    grupo.append(label);
  }
  form.append(grupo);
}

function atualizar() {
  const caixas = [...form.querySelectorAll("input")];
  const tenho = caixas.filter((c) => c.checked).map((c) => c.value);
  const n = tenho.length;
  document.querySelector("#contagem").textContent =
    n === 0 ? "Nenhum item marcado" : n === 1 ? "1 item separado" : `${n} itens separados`;
  const barra = document.querySelector("#progresso");
  barra.max = caixas.length;
  barra.value = n;

  const mensagem = n
    ? `Olá! Quero fazer meu imposto de renda. Já separei:\n- ${tenho.join("\n- ")}`
    : "Olá! Quero fazer meu imposto de renda.";
  document.querySelector("#enviar-lista").href =
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
}
form.addEventListener("change", atualizar);
atualizar();
