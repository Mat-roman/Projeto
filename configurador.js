const elemento = id => document.getElementById(id);
const parametros = new URLSearchParams(location.search);
const abas = [...document.querySelectorAll("#etapasConfigurador [role='tab']")];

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

const campos = [
  ["motor", "Motor"],
  ["potencia", "Potência"],
  ["tracao", "Tração"],
  ["cambio", "Câmbio"],
  ["lugares", "Lugares"],
  ["equipamentos", "Equipamentos"]
];

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const imagem = elemento("imagemVeiculo");
const mensagemImagem = elemento("mensagemImagem");
const anterior = elemento("imagemAnterior");
const proxima = elemento("proximaImagem");
const avancar = elemento("proximaEtapa");
const salvar = elemento("salvarConfiguracao");
const aviso = elemento("mensagemSalvar");

let veiculo;
let cor;
let versao;
let fotos = [];
let indiceFoto = 0;
let etapa = 0;

async function buscar(recurso) {
  const resposta = await fetch(`${AURORA_API}/${recurso}`);
  if (!resposta.ok) throw new Error(`${recurso}: HTTP ${resposta.status}`);

  const dados = await resposta.json();
  if (!Array.isArray(dados)) throw new Error(`Resposta inválida em ${recurso}.`);
  return dados;
}

function precoFormatado(valor) {
  const preco = Number(valor);
  if (valor == null || !String(valor).trim() || !Number.isFinite(preco)) return "Preço indisponível";
  return moeda.format(preco);
}

function exibirFoto() {
  const foto = fotos[indiceFoto];
  imagem.hidden = true;
  mensagemImagem.hidden = Boolean(foto);

  if (!foto) {
    imagem.removeAttribute("src");
    imagem.alt = "";
    return;
  }

  imagem.alt = `${veiculo.nome} — ${foto.nome}`;

  if (imagem.getAttribute("src") !== foto.url) {
    imagem.src = foto.url;
    return;
  }

  const carregada = imagem.complete && imagem.naturalWidth > 0;
  imagem.hidden = !carregada;
  mensagemImagem.hidden = carregada || !imagem.complete;
}

function atualizarFotos() {
  const vistaAtual = fotos[indiceFoto]?.id;

  fotos = vistas.map(([id, nome]) => ({
    id,
    nome,
    url: cor?.[id]?.trim() || veiculo[id]?.trim()
  })).filter(foto => foto.url);

  if (!fotos.length && veiculo.conceito_imagens) {
    fotos.push({ nome: "Imagem do modelo", url: veiculo.conceito_imagens });
  }

  indiceFoto = Math.max(0, fotos.findIndex(foto => foto.id === vistaAtual));
  anterior.disabled = fotos.length < 2;
  proxima.disabled = anterior.disabled;
  exibirFoto();
}

function navegarFotos(passo) {
  if (fotos.length < 2) return;
  indiceFoto = (indiceFoto + passo + fotos.length) % fotos.length;
  exibirFoto();
}

function criarTexto(tag, texto, classe = "") {
  const no = document.createElement(tag);
  no.className = classe;
  no.textContent = texto ?? "—";
  return no;
}

function preencherFicha(id, linhas) {
  const ficha = elemento(id);
  ficha.replaceChildren();

  for (const [rotulo, valor] of linhas) {
    ficha.append(criarTexto("dt", rotulo, "col-sm-4"), criarTexto("dd", valor, "col-sm-8"));
  }
}

function atualizarResumo() {
  preencherFicha("resumoConfiguracao", [
    ["Modelo", veiculo.nome],
    ["Cor", cor?.nome],
    ["Versão", versao?.nome],
    ["Motor", versao?.motor],
    ["Câmbio", versao?.cambio],
    ["Total", precoFormatado(versao?.preco)]
  ]);

  const retorno = new URLSearchParams({ veiculo: veiculo.nome, etapa: "resumo" });
  if (cor) retorno.set("cor", cor.id);
  if (versao) retorno.set("versao", versao.id);

  const logado = Boolean(obterSessaoAurora());
  const entrar = elemento("entrarParaSalvar");
  const minhas = elemento("minhasConfiguracoes");

  entrar.href = `./login.html?${retorno}`;
  minhas.href = entrar.href;
  entrar.hidden = logado;
  minhas.hidden = !logado;
  salvar.hidden = !logado;
  aviso.textContent = "";
}

function atualizarVersao() {
  elemento("semVersao").hidden = Boolean(versao);
  elemento("detalhesVersao").hidden = !versao;
  elemento("precoVersao").textContent = precoFormatado(versao?.preco);
  elemento("equipamentosInterior").textContent = versao?.equipamentos || "Equipamentos indisponíveis.";

  preencherFicha("fichaVersao", campos.map(([campo, rotulo]) => [rotulo, versao?.[campo]]));
  atualizarResumo();
}

function criarOpcoes(id, opcoes, escolhida, tipo, selecionar) {
  const lista = elemento(id);
  lista.replaceChildren();

  if (!opcoes.length) {
    lista.textContent = tipo === "cor" ? "Nenhuma cor cadastrada." : "Nenhuma versão cadastrada.";
    return;
  }

  for (const opcao of opcoes) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "btn btn-outline-dark text-start rounded-3 p-3";
    botao.append(criarTexto("strong", opcao.nome));

    if (tipo === "cor") {
      const amostra = document.createElement("span");
      amostra.className = "configurador-amostra d-inline-block rounded-circle border align-middle me-2";
      amostra.style.backgroundColor = opcao.hex;
      amostra.setAttribute("aria-hidden", "true");
      botao.prepend(amostra);
    } else {
      const motorECambio = [opcao.motor, opcao.cambio].filter(Boolean).join(" · ");
      botao.append(
        criarTexto("span", motorECambio, "d-block small mt-1"),
        criarTexto("span", precoFormatado(opcao.preco), "d-block mt-2")
      );
    }

    botao.classList.toggle("active", opcao === escolhida);
    botao.setAttribute("aria-pressed", String(opcao === escolhida));

    botao.onclick = () => {
      for (const item of lista.children) {
        item.classList.toggle("active", item === botao);
        item.setAttribute("aria-pressed", String(item === botao));
      }

      selecionar(opcao);
    };

    lista.append(botao);
  }
}

function compararVersoes(versoes) {
  const tabela = elemento("tabelaComparacao");
  tabela.replaceChildren();

  const cabecalho = tabela.createTHead().insertRow();

  for (const nome of ["Ficha técnica", ...versoes.map(item => item.nome)]) {
    const titulo = criarTexto("th", nome);
    titulo.scope = "col";
    cabecalho.append(titulo);
  }

  const corpo = tabela.createTBody();

  for (const [campo, rotulo] of [...campos, ["preco", "Preço"]]) {
    const linha = corpo.insertRow();
    const titulo = criarTexto("th", rotulo);
    titulo.scope = "row";
    linha.append(titulo);

    for (const item of versoes) {
      linha.insertCell().textContent =
        campo === "preco" ? precoFormatado(item.preco) : item[campo] ?? "—";
    }
  }

  elemento("botaoComparar").hidden = versoes.length < 2;
}

function mostrarEtapa(indice) {
  etapa = indice;

  abas.forEach((aba, i) => {
    const ativa = i === etapa;
    aba.classList.toggle("active", ativa);
    aba.setAttribute("aria-selected", String(ativa));
    aba.tabIndex = ativa ? 0 : -1;
    elemento(aba.getAttribute("aria-controls")).hidden = !ativa;
  });

  const seguinte = abas[etapa + 1];
  avancar.hidden = !seguinte;
  avancar.textContent = seguinte ? `Avançar: ${seguinte.textContent.trim()} →` : "";

  if (abas[etapa].id !== "aba-interior") return;
  const interior = fotos.findIndex(foto => foto.id === "interior");
  if (interior < 0) return;

  indiceFoto = interior;
  exibirFoto();
}

async function salvarConfiguracao() {
  const usuarioId = obterSessaoAurora();

  if (!usuarioId || !cor || !versao) {
    aviso.textContent = "Entre na sua conta e escolha uma versão e uma cor.";
    return;
  }

  const configuracao = {
    usuarioId,
    veiculo: veiculo.nome,
    versao: versao.nome,
    cor: cor.nome,
    preco: Number(versao.preco)
  };

  salvar.disabled = true;
  aviso.textContent = "Salvando configuração...";

  try {
    await pedirConfiguracoes("", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(configuracao)
    });
    aviso.textContent = "Configuração salva em Minhas configurações.";
  } catch (erro) {
    console.error(erro);
    aviso.textContent = erro.status === 404
      ? "Crie o recurso configuracoes no MockAPI para salvar."
      : "Não foi possível salvar a configuração.";
  } finally {
    salvar.disabled = false;
  }
}

async function iniciar() {
  const mensagem = elemento("mensagemConfigurador");

  try {
    const [veiculos, cores, versoes] = await Promise.all(
      ["veiculos", "cores", "versoes"].map(buscar)
    );

    veiculo = veiculos.find(item => item.nome === parametros.get("veiculo")) ?? veiculos[0];

    if (!veiculo) {
      mensagem.textContent = "Nenhum modelo disponível.";
      return;
    }

    const doModelo = item => String(item.veiculoId) === String(veiculo.id);
    const coresDoModelo = cores.filter(doModelo);
    const versoesDoModelo = versoes.filter(doModelo);

    cor = coresDoModelo.find(item => String(item.id) === parametros.get("cor")) ?? coresDoModelo[0];
    versao = versoesDoModelo.find(item => String(item.id) === parametros.get("versao")) ?? versoesDoModelo[0];

    criarOpcoes("listaCores", coresDoModelo, cor, "cor", opcao => {
      cor = opcao;
      atualizarFotos();
      atualizarResumo();
    });

    criarOpcoes("listaVersoes", versoesDoModelo, versao, "versao", opcao => {
      versao = opcao;
      atualizarVersao();
    });

    compararVersoes(versoesDoModelo);
    atualizarFotos();
    atualizarVersao();
    mostrarEtapa(parametros.get("etapa") === "resumo" ? abas.length - 1 : 0);
    mensagem.hidden = true;
    elemento("painelConfigurador").hidden = false;
  } catch (erro) {
    console.error(erro);
    mensagem.textContent = "Não foi possível carregar o configurador.";
  }
}

imagem.onload = () => {
  imagem.hidden = false;
  mensagemImagem.hidden = true;
};

imagem.onerror = () => {
  imagem.hidden = true;
  mensagemImagem.hidden = false;
};

anterior.onclick = () => navegarFotos(-1);
proxima.onclick = () => navegarFotos(1);
salvar.onclick = salvarConfiguracao;

abas.forEach((aba, i) => {
  aba.onclick = () => mostrarEtapa(i);

  aba.onkeydown = evento => {
    let destino;

    if (evento.key === "ArrowLeft") destino = (i + abas.length - 1) % abas.length;
    else if (evento.key === "ArrowRight") destino = (i + 1) % abas.length;
    else if (evento.key === "Home") destino = 0;
    else if (evento.key === "End") destino = abas.length - 1;
    else return;

    evento.preventDefault();
    mostrarEtapa(destino);
    abas[destino].focus();
  };
});

avancar.onclick = () => {
  if (etapa + 1 >= abas.length) return;
  mostrarEtapa(etapa + 1);
  abas[etapa].focus();
};

iniciar();