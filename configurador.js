const vistas = [
  ["diagonal_direita", "Diagonal dianteira direita"],
  ["frente", "Frente"],
  ["diagonal_esquerda", "Diagonal dianteira esquerda"],
  ["lado_esquerdo", "Lado esquerdo"],
  ["diagonal_traseira_esquerda", "Diagonal traseira esquerda"],
  ["traseira", "Traseira"],
  ["diagonal_traseira_direita", "Diagonal traseira direita"],
  ["lado_direito", "Lado direito"],
  ["interior", "Interior"]
];

const camposVersao = [
  ["motor", "Motor"],
  ["potencia", "Potência"],
  ["tracao", "Tração"],
  ["cambio", "Câmbio"],
  ["lugares", "Lugares"],
  ["equipamentos", "Equipamentos"]
];

const seletorCor = document.getElementById("seletorCor");
const seletorVersao = document.getElementById("seletorVersao");
const imagemVeiculo = document.getElementById("imagemVeiculo");
const mensagemImagem = document.getElementById("mensagemImagem");
const imagemAnterior = document.getElementById("imagemAnterior");
const proximaImagem = document.getElementById("proximaImagem");
const mensagem = document.getElementById("mensagemConfigurador");
const painel = document.getElementById("painelConfigurador");

const abas = [...document.querySelectorAll("#etapasConfigurador [role='tab']")];
const proximaEtapa = document.getElementById("proximaEtapa");
const listaVersoes = document.getElementById("listaVersoes");
const listaCores = document.getElementById("listaCores");
const botaoSalvar = document.getElementById("salvarConfiguracao");
const mensagemSalvar = document.getElementById("mensagemSalvar");

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

let etapaAtual = 0;
let veiculoAtual;
let cores = [];
let versoes = [];
let fotos = [];
let indiceFoto = 0;

async function buscarDados(recurso) {
  const resposta = await fetch(`${AURORA_API}/${recurso}`);

  if (!resposta.ok) {
    throw new Error(`Erro HTTP ${resposta.status} ao buscar ${recurso}.`);
  }

  const dados = await resposta.json();

  if (!Array.isArray(dados)) {
    throw new Error(`Formato inválido no recurso ${recurso}.`);
  }

  return dados;
}

function preencherSeletor(seletor, opcoes, textoVazio) {
  if (opcoes.length === 0) {
    seletor.replaceChildren(new Option(textoVazio, ""));
    seletor.disabled = true;
    return;
  }

  seletor.replaceChildren(...opcoes.map(item => new Option(item.nome, item.id)));
  seletor.disabled = false;
}

function exibirFoto() {
  const foto = fotos[indiceFoto];
  imagemVeiculo.hidden = true;
  mensagemImagem.hidden = Boolean(foto);

  if (!foto) {
    imagemVeiculo.removeAttribute("src");
    imagemVeiculo.alt = "";
    return;
  }

  imagemVeiculo.alt = `${veiculoAtual.nome} — ${foto.nome}`;

  if (imagemVeiculo.getAttribute("src") === foto.url) {
    const carregada = imagemVeiculo.complete && imagemVeiculo.naturalWidth > 0;
    imagemVeiculo.hidden = !carregada;
    mensagemImagem.hidden = carregada || !imagemVeiculo.complete;
    return;
  }

  imagemVeiculo.src = foto.url;
}

function atualizarGaleria() {
  const cor = cores.find(item => String(item.id) === seletorCor.value);
  const vistaAnterior = fotos[indiceFoto]?.id;

  fotos = vistas.map(([id, nome]) => ({
    id,
    nome,
    url: cor?.[id] || veiculoAtual[id]
  })).filter(foto => foto.url?.trim());

  if (fotos.length === 0 && veiculoAtual.conceito_imagens) {
    fotos.push({
      id: "conceito",
      nome: "Imagem do modelo",
      url: veiculoAtual.conceito_imagens
    });
  }

  indiceFoto = Math.max(0, fotos.findIndex(foto => foto.id === vistaAnterior));
  imagemAnterior.disabled = fotos.length < 2;
  proximaImagem.disabled = fotos.length < 2;
  exibirFoto();
}

function navegarFotos(direcao) {
  if (fotos.length < 2) {
    return;
  }

  indiceFoto = (indiceFoto + direcao + fotos.length) % fotos.length;
  exibirFoto();
}

function formatarPreco(valor) {
  const preco = Number(valor);

  return valor != null && String(valor).trim() && Number.isFinite(preco)
    ? moeda.format(preco)
    : "Preço indisponível";
}

function preencherFicha(ficha, dados) {
  ficha.replaceChildren();

  for (const [rotulo, dado] of dados) {
    const termo = document.createElement("dt");
    termo.className = "col-sm-4";
    termo.textContent = rotulo;

    const valor = document.createElement("dd");
    valor.className = "col-sm-8";
    valor.textContent = dado ?? "—";

    ficha.append(termo, valor);
  }
}

function atualizarResumo() {
  const cor = cores.find(item => String(item.id) === seletorCor.value);
  const versao = versoes.find(item => String(item.id) === seletorVersao.value);

  preencherFicha(document.getElementById("resumoConfiguracao"), [
    ["Modelo", veiculoAtual.nome],
    ["Cor", cor?.nome],
    ["Versão", versao?.nome],
    ["Motor", versao?.motor],
    ["Câmbio", versao?.cambio],
    ["Total", formatarPreco(versao?.preco)]
  ]);

  const parametros = new URLSearchParams({
    veiculo: veiculoAtual.nome,
    etapa: "resumo"
  });

  if (versao) {
    parametros.set("versao", versao.id);
  }

  if (cor) {
    parametros.set("cor", cor.id);
  }

  const logado = Boolean(obterSessaoAurora());
  const entrar = document.getElementById("entrarParaSalvar");
  const minhas = document.getElementById("minhasConfiguracoes");

  entrar.href = `./login.html?${parametros}`;
  entrar.hidden = logado;

  minhas.href = entrar.href;
  minhas.hidden = !logado;

  botaoSalvar.hidden = !logado;
  mensagemSalvar.textContent = "";
}

async function salvarConfiguracao() {
  const usuarioId = obterSessaoAurora();
  const versao = versoes.find(item => String(item.id) === seletorVersao.value);
  const cor = cores.find(item => String(item.id) === seletorCor.value);

  if (!usuarioId || !versao || !cor) {
    mensagemSalvar.textContent = "Entre na sua conta e escolha uma versão e uma cor.";
    return;
  }

  const dados = {
    usuarioId,
    veiculo: veiculoAtual.nome,
    versao: versao.nome,
    cor: cor.nome,
    preco: Number(versao.preco)
  };

  botaoSalvar.disabled = true;
  mensagemSalvar.textContent = "Salvando configuração...";

  try {
    // POST /configuracoes
    await pedirConfiguracoes("", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados)
    });

    mensagemSalvar.textContent = "Configuração salva em Minhas configurações.";
  } catch (erro) {
    console.error(erro);
    mensagemSalvar.textContent = erro.status === 404
      ? "Crie o recurso configuracoes no MockAPI para salvar."
      : "Não foi possível salvar a configuração.";
  } finally {
    botaoSalvar.disabled = false;
  }
}

function exibirVersao() {
  const versao = versoes.find(item => String(item.id) === seletorVersao.value);
  const detalhes = document.getElementById("detalhesVersao");

  detalhes.hidden = !versao;
  document.getElementById("semVersao").hidden = Boolean(versao);
  document.getElementById("precoVersao").textContent = formatarPreco(versao?.preco);
  document.getElementById("equipamentosInterior").textContent =
    versao?.equipamentos || "Equipamentos indisponíveis.";

  if (versao) {
    preencherFicha(
      document.getElementById("fichaVersao"),
      camposVersao.map(([campo, rotulo]) => [rotulo, versao[campo]])
    );
  }

  atualizarResumo();
}

function marcarOpcao(lista, id) {
  for (const botao of lista.querySelectorAll("button")) {
    const selecionado = botao.value === id;
    botao.classList.toggle("active", selecionado);
    botao.setAttribute("aria-pressed", String(selecionado));
  }
}

function criarOpcoes(lista, seletor, opcoes, tipo, aoSelecionar) {
  const botoes = opcoes.map(opcao => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.value = String(opcao.id);
    botao.className = "btn btn-outline-dark text-start rounded-3 p-3";

    const nome = document.createElement("strong");
    nome.textContent = opcao.nome;

    if (tipo === "cor") {
      const amostra = document.createElement("span");
      amostra.className = "configurador-amostra d-inline-block rounded-circle border align-middle me-2";
      amostra.style.backgroundColor = opcao.hex;
      amostra.setAttribute("aria-hidden", "true");
      botao.append(amostra, nome);
    } else {
      const ficha = document.createElement("span");
      ficha.className = "d-block small mt-1";
      ficha.textContent = [opcao.motor, opcao.cambio].filter(Boolean).join(" · ");

      const preco = document.createElement("span");
      preco.className = "d-block mt-2";
      preco.textContent = formatarPreco(opcao.preco);

      botao.append(nome, ficha, preco);
    }

    botao.addEventListener("click", () => {
      seletor.value = botao.value;
      marcarOpcao(lista, seletor.value);
      aoSelecionar();
    });

    return botao;
  });

  lista.replaceChildren(...botoes);

  if (botoes.length === 0) {
    lista.textContent = seletor.options[0].textContent;
  }

  marcarOpcao(lista, seletor.value);
}

function preencherComparacao(versoesModelo) {
  const tabela = document.getElementById("tabelaComparacao");
  const cabecalho = document.createElement("thead");
  const linhaCabecalho = cabecalho.insertRow();

  for (const titulo of ["Ficha técnica", ...versoesModelo.map(versao => versao.nome)]) {
    const coluna = document.createElement("th");
    coluna.scope = "col";
    coluna.textContent = titulo;
    linhaCabecalho.append(coluna);
  }

  const corpo = document.createElement("tbody");

  for (const [campo, rotulo] of [...camposVersao, ["preco", "Preço"]]) {
    const linha = corpo.insertRow();
    const titulo = document.createElement("th");
    titulo.scope = "row";
    titulo.textContent = rotulo;
    linha.append(titulo);

    for (const versao of versoesModelo) {
      linha.insertCell().textContent =
        campo === "preco" ? formatarPreco(versao.preco) : versao[campo] ?? "—";
    }
  }

  tabela.replaceChildren(cabecalho, corpo);
  document.getElementById("botaoComparar").hidden = versoesModelo.length < 2;
}

function mostrarEtapa(indice) {
  etapaAtual = indice;

  abas.forEach((aba, posicao) => {
    const ativa = posicao === indice;
    aba.classList.toggle("active", ativa);
    aba.setAttribute("aria-selected", String(ativa));
    aba.tabIndex = ativa ? 0 : -1;

    const secao = document.getElementById(aba.getAttribute("aria-controls"));
    secao.hidden = !ativa;
  });

  const seguinte = abas[indice + 1];
  proximaEtapa.hidden = !seguinte;
  proximaEtapa.textContent = seguinte ? `Avançar: ${seguinte.textContent.trim()} →` : "";

  if (abas[indice].id === "aba-interior") {
    const indiceInterior = fotos.findIndex(foto => foto.id === "interior");

    if (indiceInterior >= 0) {
      indiceFoto = indiceInterior;
      exibirFoto();
    }
  }
}

function carregarOpcoesDoModelo(parametros) {
  const id = String(veiculoAtual.id);
  const coresModelo = cores.filter(cor => String(cor.veiculoId) === id);
  const versoesModelo = versoes.filter(versao => String(versao.veiculoId) === id);

  preencherSeletor(seletorCor, coresModelo, "Nenhuma cor cadastrada");
  preencherSeletor(seletorVersao, versoesModelo, "Nenhuma versão cadastrada");

  const corSolicitada = parametros.get("cor");
  const versaoSolicitada = parametros.get("versao");

  if (coresModelo.some(cor => String(cor.id) === corSolicitada)) {
    seletorCor.value = corSolicitada;
  }

  if (versoesModelo.some(versao => String(versao.id) === versaoSolicitada)) {
    seletorVersao.value = versaoSolicitada;
  }

  criarOpcoes(listaCores, seletorCor, coresModelo, "cor", () => {
    atualizarGaleria();
    atualizarResumo();
  });

  criarOpcoes(listaVersoes, seletorVersao, versoesModelo, "versao", exibirVersao);
  preencherComparacao(versoesModelo);

  atualizarGaleria();
  exibirVersao();
}

async function iniciarConfigurador() {
  try {
    const [veiculos, coresRecebidas, versoesRecebidas] = await Promise.all([
      buscarDados("veiculos"),
      buscarDados("cores"),
      buscarDados("versoes")
    ]);

    if (veiculos.length === 0) {
      mensagem.textContent = "Nenhum modelo disponível.";
      return;
    }

    const parametros = new URLSearchParams(window.location.search);
    const nome = parametros.get("veiculo");

    veiculoAtual = veiculos.find(veiculo => veiculo.nome === nome) ?? veiculos[0];
    cores = coresRecebidas;
    versoes = versoesRecebidas;

    carregarOpcoesDoModelo(parametros);

    const resumo = abas.findIndex(aba => aba.id === "aba-resumo");
    mostrarEtapa(parametros.get("etapa") === "resumo" ? resumo : 0);

    mensagem.hidden = true;
    painel.hidden = false;
  } catch (erro) {
    console.error(erro);
    mensagem.textContent = "Não foi possível carregar o configurador.";
  }
}

imagemVeiculo.addEventListener("load", () => {
  imagemVeiculo.hidden = false;
  mensagemImagem.hidden = true;
});

imagemVeiculo.addEventListener("error", () => {
  imagemVeiculo.hidden = true;
  mensagemImagem.hidden = false;
});

imagemAnterior.addEventListener("click", () => navegarFotos(-1));
proximaImagem.addEventListener("click", () => navegarFotos(1));
botaoSalvar.addEventListener("click", salvarConfiguracao);

abas.forEach((aba, indice) => {
  aba.addEventListener("click", () => mostrarEtapa(indice));

  aba.addEventListener("keydown", evento => {
    const destinos = {
      ArrowLeft: (indice + abas.length - 1) % abas.length,
      ArrowRight: (indice + 1) % abas.length,
      Home: 0,
      End: abas.length - 1
    };

    const destino = destinos[evento.key];

    if (destino !== undefined) {
      evento.preventDefault();
      mostrarEtapa(destino);
      abas[destino].focus();
    }
  });
});

proximaEtapa.addEventListener("click", () => {
  mostrarEtapa(etapaAtual + 1);
  abas[etapaAtual].focus();
});

iniciarConfigurador();