const API = "https://6af25ef242c6561ced3934b1.mockapi.io/api/resources";

async function buscarDados(recurso) {
  const resposta = await fetch(`${API}/${recurso}`);

  if (!resposta.ok) {
    throw new Error(`Erro ao buscar ${recurso}`);
  }

  return resposta.json();
}

async function carregarImagens() {
  try {
    const imagens = await buscarDados("imagens");
    criarCarousel(imagens);
  } catch (erro) {
    console.error("Erro nas imagens:", erro);
  }
}

function criarCarousel(imagens) {
  const carousel = document.getElementById("imagensCarousel");
  carousel.replaceChildren();

  imagens.forEach((item, index) => {
    const slide = document.createElement("div");
    slide.className = "carousel-item";

    if (index === 0) slide.classList.add("active");

    slide.dataset.bsInterval = "5000";
    
    const img = document.createElement("img");
    img.src = item.imagem;
    img.alt = item.nome;
    img.className = "d-block w-100";

    const link = document.createElement("a");
    link.href = "./modelos.html";
    link.setAttribute("aria-label", `${item.nome} - ver modelos`);
    link.appendChild(img);

    slide.appendChild(link);
    carousel.appendChild(slide);
  });

  if (imagens.length > 1) {
    bootstrap.Carousel.getOrCreateInstance(
      document.getElementById("carouselExampleInterval"),
      { interval: 5000, ride: false, pause: false }
    ).cycle();
  }
}

async function carregarVeiculos() {
  const container = document.getElementById("cardsVeiculos");
  try {
    const veiculos = await buscarDados("veiculos");
    criarCards(veiculos);
  } catch (erro) {
    console.error("Erro nos veículos:", erro);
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
    coluna.className = "col-12 col-lg-6";

    const card = document.createElement("article");
    card.className = "card card-aurora h-100";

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
    botao.textContent = "SAIBA MAIS";
    botao.href = `./configurador.html?veiculo=${encodeURIComponent(veiculo.nome)}`;


    const destino = botao.href;
    img.style.cursor = "pointer";
    img.onclick = () => (location.href = destino);
    titulo.style.cursor = "pointer";
    titulo.onclick = () => (location.href = destino);

    corpo.append(titulo, descricao, botao);
    card.append(img, corpo);
    coluna.appendChild(card);
    container.appendChild(coluna);
  });
}

function iniciar() {
  carregarImagens();
  carregarVeiculos();
}

iniciar();
