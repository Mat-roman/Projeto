const AURORA_API = "https://6af25ef242c6561ced3934b1.mockapi.io/api/resources";
const RECURSO_CONFIGURACOES = `${AURORA_API}/configuracoes`;
const USUARIO_AURORA = "aurora";
const CHAVE_LOGIN = "aurora.login";

function estaLogado() {
  return localStorage.getItem(CHAVE_LOGIN) === USUARIO_AURORA;
}

async function pedirConfiguracoes(caminho = "", opcoes) {
  const resposta = await fetch(RECURSO_CONFIGURACOES + caminho, opcoes);
  if (resposta.ok) {
    return resposta;
  }
  const erro = new Error(`HTTP ${resposta.status} em /configuracoes`);
  erro.status = resposta.status;
  throw erro;
}

function iniciarAreaUsuario(formulario) {
  const painelLogin = document.getElementById("painelLogin");
  const painelConta = document.getElementById("painelConta");
  const erroLogin = document.getElementById("erroLogin");
  const mensagem = document.getElementById("mensagemConta");
  const lista = document.getElementById("listaSalvas");
  const voltar = document.getElementById("voltarAoConfigurador");

  let carregamento = 0;

  voltar.href = `./Configurador.html${window.location.search}`;

  function criarItem(configuracao) {
    const item = document.createElement("li");
    item.className = "list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2";

    const dados = document.createElement("div");
    const veiculo = document.createElement("strong");
    veiculo.textContent = configuracao.veiculo;

    const detalhes = document.createElement("span");
    detalhes.className = "d-block small text-body-secondary";
    detalhes.textContent = [configuracao.versao, configuracao.cor].filter(Boolean).join(" · ");
    dados.append(veiculo, detalhes);

    const remover = document.createElement("button");
    remover.type = "button";
    remover.className = "btn btn-outline-danger btn-sm";
    remover.textContent = "Excluir";
    remover.setAttribute("aria-label", `Excluir configuração de ${configuracao.veiculo}`);

    remover.onclick = async () => {
      const vez = carregamento;
      remover.disabled = true;

      try {
        await pedirConfiguracoes(`/${encodeURIComponent(configuracao.id)}`, {
          method: "DELETE"
        });

        if (vez !== carregamento) {
          return;
        }
        item.remove();

      } catch (erro) {
        console.error(erro);
        if (vez !== carregamento) {
          return;
        }
        mensagem.textContent = "Não foi possível excluir a configuração.";
        remover.disabled = false;
      }
    };

    item.append(dados, remover);
    return item;
  }

  async function exibirAreaUsuario() {
    const vez = ++carregamento;
    const logado = estaLogado();

    painelLogin.hidden = logado;
    painelConta.hidden = !logado;
    lista.replaceChildren();

    if (!logado) {
      return;
    }

    try {
      const resposta = await pedirConfiguracoes();
      const salvas = await resposta.json();

      if (vez !== carregamento) {
        return;
      }
      lista.replaceChildren(...salvas.map(criarItem));
      mensagem.textContent = salvas.length ? "" : "Nenhuma configuração salva.";
    } catch (erro) {
      console.error(erro);
      if (vez !== carregamento) {
        return;
      }
    }
  }

  formulario.onsubmit = evento => {
    evento.preventDefault();

    const usuario = document.getElementById("usuario").value.trim().toLowerCase();
    const senha = document.getElementById("senha").value;

    if (usuario !== USUARIO_AURORA || senha !== "1234") {
      erroLogin.textContent = "Usuário ou senha incorretos.";
      erroLogin.hidden = false;
      return;
    }

    localStorage.setItem(CHAVE_LOGIN, USUARIO_AURORA);
    formulario.reset();
    erroLogin.hidden = true;
    exibirAreaUsuario();
  };

  document.getElementById("sair").onclick = () => {
    localStorage.removeItem(CHAVE_LOGIN);
    exibirAreaUsuario();
  };

  exibirAreaUsuario();
}

const formularioLogin = document.getElementById("formLogin");
if (formularioLogin) iniciarAreaUsuario(formularioLogin);