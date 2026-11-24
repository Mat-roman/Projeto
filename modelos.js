const API = "https://6af25ef242c6561ced3934b1.mockapi.io/api/resources";

async function buscarDados(recurso) {
  const resposta = await fetch(`${API}/${recurso}`);

  if (!resposta.ok) {
    throw new Error(`Erro ao buscar ${recurso}`);
  }

  return resposta.json();
}

async function carregarVeiculos() {
  const container = document.getElementById("cardsVeiculos");
  container.textContent = "Carregando modelos...";

  try {
    const veiculos = await buscarDados("veiculos");
    criarCards(veiculos);
  } catch (erro) {
    console.error("Erro nos veículos:", erro);
    container.textContent = "Não foi possível carregar os modelos.";
  }
}

function criarCards(veiculos) {
  const container = document.getElementById("cardsVeiculos");
  container.replaceChildren();

  if (veiculos.length === 0) {
    container.textContent = "Nenhum veículo encontrado.";
    return;
  }

  veiculos.forEach(veiculo => {
    const coluna = document.createElement("div");
    coluna.className = "col-12";

    const card = document.createElement("article");
    card.className = "card card-aurora h-100 w-100";

    const img = document.createElement("img");
    img.src = veiculo.conceito_imagens;
    img.alt = veiculo.nome;
    img.className = "card-img-top";

    const corpo = document.createElement("div");
    corpo.className = "card-body";

    const titulo = document.createElement("h3");
    titulo.className = "card-title";
    titulo.textContent = `${veiculo.nome} - ${veiculo.tipo}`;

    const descricao = document.createElement("p");
    descricao.className = "card-text";
    descricao.textContent = veiculo.descricao || "";

    const botao = document.createElement("a");
    botao.className = "btn btn-aurora";
    botao.textContent = "CONFIGURAR";
    botao.href = `./Configurador.html?veiculo=${encodeURIComponent(veiculo.nome)}`;

    corpo.append(titulo, descricao, botao);
    card.append(img, corpo);
    coluna.appendChild(card);
    container.appendChild(coluna);
  });
}

carregarVeiculos();