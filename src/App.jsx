
import { useState, useEffect } from "react";
import {
  Gamepad2,
  Users,
  MessageCircle,
  Send,
  LogOut,
  Swords,
} from "lucide-react";

import {
  ref,
  push,
  set,
  onValue,
  onDisconnect,
  remove,
  query,
  limitToLast,
} from "firebase/database";

import { database } from "./firebase";
import "./App.css";

function App() {
  const [nome, setNome] = useState("");
  const [entrou, setEntrou] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [mensagens, setMensagens] = useState([]);
  const [jogadores, setJogadores] = useState([]);
  const [jogadorId, setJogadorId] = useState("");
  const [erro, setErro] = useState("");

  const sala = "sala-principal";

  useEffect(() => {
    if (!entrou || !jogadorId) return;

    const jogadoresRef = ref(database, `salas/${sala}/jogadores`);

    const mensagensRef = query(
      ref(database, `salas/${sala}/mensagens`),
      limitToLast(100)
    );

    const pararJogadores = onValue(
      jogadoresRef,
      (snapshot) => {
        const dados = snapshot.val() || {};

        const listaJogadores = Object.entries(dados)
          .map(([id, jogador]) => ({
            id,
            ...jogador,
          }))
          .filter((jogador) => jogador.nome);

        setJogadores(listaJogadores);
      },
      (error) => setErro(error.message)
    );

    const pararMensagens = onValue(
      mensagensRef,
      (snapshot) => {
        const dados = snapshot.val() || {};

        const listaMensagens = Object.entries(dados).map(
          ([id, item]) => ({
            id,
            ...item,
            horario: new Date(item.horario).toLocaleTimeString(
              "pt-BR",
              {
                hour: "2-digit",
                minute: "2-digit",
              }
            ),
          })
        );

        setMensagens(listaMensagens);
      },
      (error) => setErro(error.message)
    );

    return () => {
      pararJogadores();
      pararMensagens();
    };
  }, [entrou, jogadorId]);

  async function entrarNaSala() {
    const apelido = nome.trim();

    if (apelido.length < 2) {
      alert("Digite um nome com pelo menos 2 letras!");
      return;
    }

    const id = crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString();

    const jogadorRef = ref(
      database,
      `salas/${sala}/jogadores/${id}`
    );

    try {
      setErro("");

      await onDisconnect(jogadorRef).remove();

      await set(jogadorRef, {
        nome: apelido,
        entrouEm: Date.now(),
      });

      setJogadorId(id);
      setNome(apelido);
      setEntrou(true);
    } catch (error) {
      setErro("Não foi possível entrar: " + error.message);
    }
  }

  async function enviarMensagem(e) {
    e.preventDefault();

    const texto = mensagem.trim();

    if (!texto || !jogadorId) return;

    try {
      await push(ref(database, `salas/${sala}/mensagens`), {
        nome,
        jogadorId,
        texto,
        horario: Date.now(),
      });

      setMensagem("");
      setErro("");
    } catch (error) {
      setErro("Não foi possível enviar: " + error.message);
    }
  }

  async function sairDaSala() {
    try {
      if (jogadorId) {
        await remove(
          ref(database, `salas/${sala}/jogadores/${jogadorId}`)
        );
      }
    } catch (error) {
      setErro("Erro ao sair: " + error.message);
    }

    setEntrou(false);
    setJogadorId("");
    setJogadores([]);
    setMensagens([]);
    setMensagem("");
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">
          <Gamepad2 size={30} />
          <span>
            GAME<span className="logo-destaque">LOBBY</span>
          </span>
        </div>

        <div className="status">
          <span className="status-bolinha"></span>
          SALA ONLINE
        </div>
      </header>

      {erro && <p className="aviso">{erro}</p>}

      {!entrou ? (
        <main className="entrada">
          <div className="entrada-icone">
            <Swords size={48} />
          </div>

          <p className="subtitulo">
            SUA PRÓXIMA PARTIDA COMEÇA AQUI
          </p>

          <h1>
            ENCONTRE SUA <span>PARTY</span>
          </h1>

          <p className="descricao">
            Entre na sala, conheça jogadores e prepare-se para jogar!
          </p>

          <div className="form-entrada">
            <label>SEU NICKNAME</label>

            <input
              type="text"
              placeholder="Digite seu nome de jogador..."
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={16}
            />

            <button onClick={entrarNaSala}>
              ENTRAR NA SALA <Gamepad2 size={20} />
            </button>
          </div>

          <p className="rodape-entrada">
            <Users size={16} /> CONECTE-SE COM OUTROS JOGADORES
          </p>
        </main>
      ) : (
        <main className="painel">
          <div className="boas-vindas">
            <div>
              <p className="subtitulo">BEM-VINDO À ARENA</p>
              <h1>
                OLÁ, <span>{nome}</span>!
              </h1>
            </div>

            <button className="botao-sair" onClick={sairDaSala}>
              <LogOut size={18} /> SAIR
            </button>
          </div>

          <div className="conteudo">
            <section className="jogadores">
              <div className="titulo-card">
                <Users size={21} />
                <h2>JOGADORES ({jogadores.length})</h2>
              </div>

              {jogadores.map((jogador) => (
                <div className="jogador" key={jogador.id}>
                  <div className="avatar">
                    {jogador.nome.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <strong>{jogador.nome}</strong>
                    <small>
                      {jogador.id === jogadorId
                        ? "Você • Online"
                        : "Online"}
                    </small>
                  </div>

                  <span className="status-bolinha"></span>
                </div>
              ))}

              <p className="aviso">
                Você está na sala de espera. Convide seus amigos!
              </p>
            </section>

            <section className="chat">
              <div className="titulo-card">
                <MessageCircle size={21} />
                <h2>CHAT DA SALA</h2>
              </div>

              <div className="mensagens">
                {mensagens.length === 0 ? (
                  <div className="mensagem-vazia">
                    <MessageCircle size={38} />
                    <p>Nenhuma mensagem ainda.</p>
                    <small>Seja o primeiro a conversar!</small>
                  </div>
                ) : (
                  mensagens.map((item) => (
                    <div className="mensagem" key={item.id}>
                      <div className="mensagem-info">
                        <strong>{item.nome}</strong>
                        <small>{item.horario}</small>
                      </div>

                      <p>{item.texto}</p>
                    </div>
                  ))
                )}
              </div>

              <form className="form-chat" onSubmit={enviarMensagem}>
                <input
                  type="text"
                  placeholder="Digite sua mensagem..."
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  maxLength={300}
                />

                <button type="submit" aria-label="Enviar mensagem">
                  <Send size={20} />
                </button>
              </form>
            </section>
          </div>
        </main>
      )}
    </div>
  );
}

export default App;
