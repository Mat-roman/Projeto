const AURORA_API = "https://6af25ef242c6561ced3934b1.mockapi.io/api/resources";
const RECURSO_CONFIGURACOES = `${AURORA_API}/configuracoes`;
const CHAVE_SESSAO = "aurora.sessaoDemo";
const CHAVE_NAVEGADOR = "aurora.usuarioDemo";

function obterSessaoAurora() {
  return sessionStorage.getItem(CHAVE_SESSAO);
}

function iniciarSessaoAurora(usuario, senha) {
  if (usuario.trim().toLowerCase() !== "aurora" || senha !== "1234") {
    return false;
  }

  let usuarioId = localStorage.getItem(CHAVE_NAVEGADOR);

  if (!usuarioId) {
    const numeros = crypto.getRandomValues(new Uint32Array(4));
    usuarioId = Array.from(
      numeros,
      numero => numero.toString(16).padStart(8, "0")
    ).join("");

    localStorage.setItem(CHAVE_NAVEGADOR, usuarioId);
  }

  sessionStorage.setItem(CHAVE_SESSAO, usuarioId);
  return true;
}

async function pedirConfiguracoes(caminho = "", opcoes) {
  const resposta = await fetch(RECURSO_CONFIGURACOES + caminho, opcoes);

  if (!resposta.ok) {
    const erro = new Error(`HTTP ${resposta.status} em /configuracoes`);
    erro.status = resposta.status;
    throw erro;
  }

  return resposta;
}

function iniciarAreaUsuario(formulario) {
  const painelLogin = document.getElementById("painelLogin");
  const painelConta = document.getElementById("painelConta");
  const erroLogin = document.getElementById("erroLogin");
  const mensagem = document.getElementById("mensagemConta");
  const lista = document.getElementById("listaSalvas");
  const voltar = document.getElementById("voltarAoConfigurador");

  const parametros = new URLSearchParams(window.location.search);
  const retorno = new URLSearchParams();

  for (const chave of ["veiculo", "versao", "cor", "etapa"]) {
    if (parametros.has(chave)) {
      retorno.set(chave, parametros.get(chave));
    }
  }

  if (retorno.size > 0) {
    voltar.href = `./Configurador.html?${retorno}`;
  }

  let carregamento = 0;

  function criarItem(configuracao) {
    const item = document.createElement("li");
    item.className = "list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2";

    const dados = document.createElement("div");
    const veiculo = document.createElement("strong");
    veiculo.textContent = configuracao.veiculo;

    const detalhes = document.createElement("span");
    detalhes.className = "d-block small text-body-secondary";
    detalhes.textContent = [configuracao.versao, configuracao.cor]
      .filter(Boolean)
      .join(" · ");

    dados.append(veiculo, detalhes);

    const remover = document.createElement("button");
    remover.type = "button";
    remover.className = "btn btn-outline-danger btn-sm";
    remover.textContent = "Excluir";
    remover.setAttribute("aria-label", `Excluir configuração de ${configuracao.veiculo}`);

    remover.addEventListener("click", async () => {
      const vez = carregamento;
      remover.disabled = true;
      mensagem.textContent = "Excluindo configuração...";

      try {
        // DELETE /configuracoes/:id
        await pedirConfiguracoes(`/${encodeURIComponent(configuracao.id)}`, {
          method: "DELETE"
        });

        if (vez !== carregamento) {
          return;
        }

        item.remove();
        mensagem.textContent = lista.children.length
          ? "Configuração excluída."
          : "Configuração excluída. Nenhuma configuração salva.";
      } catch (erro) {
        console.error(erro);

        if (vez === carregamento) {
          mensagem.textContent = "Não foi possível excluir a configuração.";
          remover.disabled = false;
        }
      }
    });

    item.append(dados, remover);
    return item;
  }

  async function exibirAreaUsuario() {
    const vez = ++carregamento;
    const usuarioId = obterSessaoAurora();

    painelLogin.hidden = Boolean(usuarioId);
    painelConta.hidden = !usuarioId;
    lista.replaceChildren();
    mensagem.textContent = "";

    if (!usuarioId) {
      return;
    }

    mensagem.textContent = "Carregando configurações...";

    try {
      // GET /configuracoes?usuarioId=...
      const filtro = new URLSearchParams({ usuarioId });
      const resposta = await pedirConfiguracoes(`?${filtro}`);
      const dados = await resposta.json();
      const salvas = dados.filter(configuracao => configuracao.usuarioId === usuarioId);

      if (vez !== carregamento) {
        return;
      }

      lista.replaceChildren(...salvas.map(criarItem));
      mensagem.textContent = salvas.length ? "" : "Nenhuma configuração salva.";
    } catch (erro) {
      console.error(erro);

      if (vez === carregamento) {
        mensagem.textContent = erro.status === 404
          ? "Crie o recurso configuracoes no MockAPI para carregar a lista."
          : "Não foi possível carregar as configurações.";
      }
    }
  }

  formulario.addEventListener("submit", evento => {
    evento.preventDefault();

    const usuario = document.getElementById("usuario").value;
    const senha = document.getElementById("senha").value;

    if (!iniciarSessaoAurora(usuario, senha)) {
      erroLogin.textContent = "Usuário ou senha incorretos.";
      erroLogin.hidden = false;
      return;
    }

    formulario.reset();
    erroLogin.hidden = true;
    exibirAreaUsuario();
  });

  document.getElementById("sair").addEventListener("click", () => {
    sessionStorage.removeItem(CHAVE_SESSAO);
    exibirAreaUsuario();
  });

  exibirAreaUsuario();
}

const formularioLogin = document.getElementById("formLogin");

if (formularioLogin) {
  iniciarAreaUsuario(formularioLogin);
}