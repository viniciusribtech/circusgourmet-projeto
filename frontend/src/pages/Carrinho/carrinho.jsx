import { useEffect, useState } from "react";
import Navbar from "../../components/BarraNav/navbar.jsx";
import CabecalhoPagina from "../../components/CabecalhoPagina/cabecalhoPagina.jsx";
import Botao from "../../components/Botao/botao.jsx";
import CampoPesquisa from "../../components/CampoPesquisa/campoPesquisa.jsx";
import TabelaGenerica from "../../components/TabelaGenerica/tabelaGenerica.jsx";
import Paginacao from "../../components/Paginacao/paginacao.jsx";
import PopUpFormulario from "../../components/PopUpFormulario/popUpFormulario.jsx";
import PopUpConfirmacao from "../../components/PopUpConfirmacao/popUpConfirmacao.jsx";

import {
  listarCarrinhos,
  buscarCarrinhos,
  cadastrarCarrinho,
  atualizarCarrinho,
  excluirCarrinho,
  listarEventosDisponiveisDoCarrinho,
  listarEventosDoCarrinho,
  alocarCarrinhoEvento,
  desalocarCarrinhoEvento,
  mensagemDeErro
} from "../../services/carrinhoService.js";

import "./carrinho.css";

function Carrinhos() {
  const [carrinhos, setCarrinhos] = useState([]);
  const [termo, setTermo] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [paginaAtual, setPaginaAtual] = useState(1);
  const carrinhosPorPagina = 4;

  const [popupAberto, setPopupAberto] = useState(false);
  const [carrinhoEditando, setCarrinhoEditando] = useState(null);

  const [popupExclusaoAberto, setPopupExclusaoAberto] = useState(false);
  const [carrinhoExcluindo, setCarrinhoExcluindo] = useState(null);

  // Estado do modal de alocação
  const [alocacaoAberta, setAlocacaoAberta] = useState(false);
  const [carrinhoAlocando, setCarrinhoAlocando] = useState(null);
  const [eventosDisponiveis, setEventosDisponiveis] = useState([]);
  const [eventosAlocados, setEventosAlocados] = useState([]);
  const [eventoSelecionado, setEventoSelecionado] = useState("");
  const [carregandoAlocacao, setCarregandoAlocacao] = useState(false);
  const [erroAlocacao, setErroAlocacao] = useState("");
  const [processandoAlocacao, setProcessandoAlocacao] = useState(false);

  const colunas = [
    { titulo: "ID", campo: "id_carrinho", largura: "80px" },
    { titulo: "TIPO BASE", campo: "tipo_base" },
    {
      titulo: "CAPACIDADE",
      campo: "capacidade",
      render: (item) => `${item.capacidade} pessoas`
    },
    {
      titulo: "STATUS",
      campo: "ativo",
      render: (item) => (
        <span className={`badge-status ${item.ativo ? "ativo" : "inativo"}`}>
          {item.ativo ? "Ativo" : "Inativo"}
        </span>
      )
    },
    {
      titulo: "ALOCAÇÃO",
      render: (item) => (
        <button
          type="button"
          className="botao-alocar"
          onClick={() => abrirAlocacao(item)}
          disabled={!item.ativo}
          title={item.ativo ? "Alocar a um evento" : "Carrinho inativo"}
        >
          Alocar
        </button>
      )
    }
  ];

  const carregarCarrinhos = async () => {
    try {
      setCarregando(true);
      setErro("");
      const dados = await listarCarrinhos();
      setCarrinhos(dados);
      setPaginaAtual(1);
    } catch (err) {
      console.error(err);
      setErro(mensagemDeErro(err));
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarCarrinhos();
  }, []);

  const pesquisarCarrinhos = async () => {
    const pesquisa = termo.trim();
    if (!pesquisa) {
      setErro("Preencha a barra de pesquisa!");
      return;
    }

    try {
      setCarregando(true);
      setErro("");
      const dados = await buscarCarrinhos(pesquisa);
      setCarrinhos(dados);
      setPaginaAtual(1);
      if (dados.length === 0) setErro("Resultados não encontrados!");
    } catch (err) {
      console.error(err);
      setErro(mensagemDeErro(err));
    } finally {
      setCarregando(false);
    }
  };

  const limparPesquisa = async () => {
    setTermo("");
    setErro("");
    await carregarCarrinhos();
  };

  const abrirCadastro = () => {
    setCarrinhoEditando(null);
    setPopupAberto(true);
  };

  const abrirEdicao = (carrinho) => {
    setCarrinhoEditando(carrinho);
    setPopupAberto(true);
  };

  const fecharPopup = () => {
    setPopupAberto(false);
    setCarrinhoEditando(null);
  };

  const salvarCarrinho = async (dados) => {
    try {
      if (carrinhoEditando) {
        await atualizarCarrinho(carrinhoEditando.id_carrinho, dados);
      } else {
        await cadastrarCarrinho(dados);
      }
      fecharPopup();
      await carregarCarrinhos();
    } catch (err) {
      console.error(err);
      alert(mensagemDeErro(err));
    }
  };

  const excluirCarrinhoSelecionado = (carrinho) => {
    setCarrinhoExcluindo(carrinho);
    setPopupExclusaoAberto(true);
  };

  const confirmarExclusao = async () => {
    try {
      await excluirCarrinho(carrinhoExcluindo.id_carrinho);
      setPopupExclusaoAberto(false);
      setCarrinhoExcluindo(null);
      await carregarCarrinhos();
    } catch (err) {
      console.error(err);
      alert(mensagemDeErro(err));
    }
  };

  // -------------------------------------------------------------------------
  // Alocação manual
  // -------------------------------------------------------------------------

  const recarregarAlocacao = async (idCarrinho) => {
    const [disp, aloc] = await Promise.all([
      listarEventosDisponiveisDoCarrinho(idCarrinho),
      listarEventosDoCarrinho(idCarrinho)
    ]);
    setEventosDisponiveis(disp);
    setEventosAlocados(aloc);
  };

  const abrirAlocacao = async (carrinho) => {
    setCarrinhoAlocando(carrinho);
    setAlocacaoAberta(true);
    setEventoSelecionado("");
    setErroAlocacao("");
    setCarregandoAlocacao(true);
    try {
      await recarregarAlocacao(carrinho.id_carrinho);
    } catch (err) {
      console.error(err);
      setErroAlocacao(mensagemDeErro(err));
    } finally {
      setCarregandoAlocacao(false);
    }
  };

  const confirmarAlocacao = async () => {
    if (!eventoSelecionado) {
      setErroAlocacao("Selecione um evento.");
      return;
    }
    setProcessandoAlocacao(true);
    setErroAlocacao("");
    try {
      await alocarCarrinhoEvento(carrinhoAlocando.id_carrinho, Number(eventoSelecionado));
      setEventoSelecionado("");
      await recarregarAlocacao(carrinhoAlocando.id_carrinho);
    } catch (err) {
      console.error(err);
      setErroAlocacao(mensagemDeErro(err));
    } finally {
      setProcessandoAlocacao(false);
    }
  };

  const removerAlocacao = async (idEvento) => {
    setProcessandoAlocacao(true);
    setErroAlocacao("");
    try {
      await desalocarCarrinhoEvento(carrinhoAlocando.id_carrinho, idEvento);
      await recarregarAlocacao(carrinhoAlocando.id_carrinho);
    } catch (err) {
      console.error(err);
      setErroAlocacao(mensagemDeErro(err));
    } finally {
      setProcessandoAlocacao(false);
    }
  };

  const fecharAlocacao = () => {
    if (processandoAlocacao) return;
    setAlocacaoAberta(false);
    setCarrinhoAlocando(null);
    setEventosDisponiveis([]);
    setEventosAlocados([]);
    setEventoSelecionado("");
    setErroAlocacao("");
  };

  const totalPaginas = Math.ceil(carrinhos.length / carrinhosPorPagina);
  const indiceInicial = (paginaAtual - 1) * carrinhosPorPagina;
  const carrinhosDaPagina = carrinhos.slice(indiceInicial, indiceInicial + carrinhosPorPagina);

  const mudarPagina = (pagina) => {
    if (pagina >= 1 && pagina <= totalPaginas) setPaginaAtual(pagina);
  };

  return (
    <>
      <Navbar />

      <main className="pagina-carrinhos">
        <div className="cabecalho-carrinhos">
          <CabecalhoPagina
            titulo="Gestão de Carrinhos"
            subtitulo="Gerencie os carrinhos gourmet e aloque-os aos eventos."
          />
          <Botao onClick={abrirCadastro}>Novo Carrinho</Botao>
        </div>

        <div className="area-filtros">
          <CampoPesquisa
            valor={termo}
            onChange={setTermo}
            onPesquisar={pesquisarCarrinhos}
            onLimpar={limparPesquisa}
            placeholder="Pesquisar por tipo de base ou ID..."
          />
        </div>

        {carregando ? (
          <div className="mensagem-tabela">Carregando carrinhos...</div>
        ) : erro ? (
          <div className="mensagem-tabela erro">{erro}</div>
        ) : (
          <>
            <TabelaGenerica
              colunas={colunas}
              dados={carrinhosDaPagina}
              chaveId="id_carrinho"
              onEditar={abrirEdicao}
              onExcluir={excluirCarrinhoSelecionado}
              mensagemVazia="Nenhum carrinho encontrado."
            />

            <div className="rodape-tabela">
              <span>
                Exibindo {carrinhos.length === 0 ? 0 : indiceInicial + 1}-
                {Math.min(indiceInicial + carrinhosPorPagina, carrinhos.length)} de{" "}
                {carrinhos.length} carrinhos
              </span>

              <Paginacao
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                onMudarPagina={mudarPagina}
              />
            </div>
          </>
        )}
      </main>

      <PopUpFormulario
        aberto={popupAberto}
        titulo={carrinhoEditando ? "Editar Carrinho" : "Novo Carrinho"}
        subtitulo={
          carrinhoEditando
            ? "Edite os dados técnicos do carrinho."
            : "Cadastre as informações técnicas do novo carrinho para a frota."
        }
        cliente={carrinhoEditando}
        campos={[
          {
            nome: "tipo_base",
            label: "Tipo de Base",
            placeholder: "Ex: Pequeno, Medio, Grande"
          },
          {
            nome: "capacidade",
            label: "Capacidade (pessoas)",
            placeholder: "Ex: 50"
          },
          {
            nome: "ativo",
            label: "Carrinho ativo",
            tipo: "checkbox",
            obrigatorio: false,
            valorPadrao: true
          }
        ]}
        onSalvar={salvarCarrinho}
        onFechar={fecharPopup}
      />

      <PopUpConfirmacao
        aberto={popupExclusaoAberto}
        titulo="Excluir carrinho"
        mensagem={
          carrinhoExcluindo
            ? `Deseja realmente excluir o carrinho #${carrinhoExcluindo.id_carrinho} (${carrinhoExcluindo.tipo_base})?`
            : ""
        }
        onConfirmar={confirmarExclusao}
        onFechar={() => {
          setPopupExclusaoAberto(false);
          setCarrinhoExcluindo(null);
        }}
      />

      {alocacaoAberta && (
        <div className="popup-alocacao-fundo">
          <div className="popup-alocacao">
            <div className="popup-alocacao-cabecalho">
              <h2>Alocar Carrinho #{carrinhoAlocando?.id_carrinho}</h2>
              <p>
                {carrinhoAlocando?.tipo_base} — capacidade {carrinhoAlocando?.capacidade}
              </p>
            </div>

            {carregandoAlocacao ? (
              <div className="mensagem-tabela">Carregando eventos...</div>
            ) : (
              <>
                <div className="campo-alocacao">
                  <label>Eventos disponíveis (sem conflito de horário)</label>
                  <div className="linha-alocacao">
                    <select
                      value={eventoSelecionado}
                      onChange={(e) => setEventoSelecionado(e.target.value)}
                      disabled={processandoAlocacao || eventosDisponiveis.length === 0}
                    >
                      <option value="">Selecione um evento</option>
                      {eventosDisponiveis.map((ev) => (
                        <option key={ev.id_evento} value={ev.id_evento}>
                          #{ev.id_evento} — {ev.nome_evento} ({ev.data_evento} {ev.horario_inicio}–{ev.horario_fim})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="botao-alocar-confirmar"
                      onClick={confirmarAlocacao}
                      disabled={processandoAlocacao || !eventoSelecionado}
                    >
                      {processandoAlocacao ? "Alocando..." : "Alocar"}
                    </button>
                  </div>
                  {eventosDisponiveis.length === 0 && (
                    <p className="aviso-alocacao">
                      Nenhum evento disponível para este carrinho no momento
                      (todos os eventos futuros conflitam com alocações existentes).
                    </p>
                  )}
                </div>

                <div className="campo-alocacao">
                  <label>Eventos já alocados</label>
                  {eventosAlocados.length === 0 ? (
                    <p className="aviso-alocacao">Nenhum evento alocado.</p>
                  ) : (
                    <ul className="lista-alocacoes">
                      {eventosAlocados.map((ev) => (
                        <li key={ev.id_evento}>
                          <span>
                            #{ev.id_evento} — {ev.nome_evento} ({ev.data_evento} {ev.horario_inicio}–{ev.horario_fim})
                          </span>
                          <button
                            type="button"
                            className="botao-remover-alocacao"
                            onClick={() => removerAlocacao(ev.id_evento)}
                            disabled={processandoAlocacao}
                          >
                            Remover
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {erroAlocacao && <div className="erro-alocacao">{erroAlocacao}</div>}
              </>
            )}

            <div className="acoes-alocacao">
              <button type="button" onClick={fecharAlocacao} disabled={processandoAlocacao}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Carrinhos;