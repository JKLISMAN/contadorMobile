import { useState, useEffect } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";

import {
  buscarTarefas,
  criarTarefa,
  atualizarTarefa,
  atualizarStatusTarefa,
  excluirTarefa,
} from "../services/api";

export default function TarefasScreen() {
  const [tarefas, setTarefas] = useState([]);

  const [titulo, setTitulo] = useState("");

  const [editandoId, setEditandoId] = useState(null);

  const [tituloEdicao, setTituloEdicao] = useState("");

  const [carregando, setCarregando] = useState(true);

  const [salvando, setSalvando] = useState(false);

  const [atualizando, setAtualizando] = useState(false);

  const [erro, setErro] = useState("");

  // Filtro selecionado: "todas" | "concluidas" | "pendentes"
  const [filtro, setFiltro] = useState("todas");

  // =================================
  // CONSULTAR TAREFAS
  // =================================

  async function carregarTarefas() {
    try {
      setErro("");

      const dados = await buscarTarefas();

      setTarefas(dados);
    } catch (error) {
      console.error(error);

      setErro("Não foi possível carregar as tarefas.");
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  useEffect(() => {
    carregarTarefas();
  }, []);

  // =================================
  // DASHBOARD (indicadores)
  // =================================

  const totalTarefas = tarefas.length;
  const tarefasConcluidas = tarefas.filter((tarefa) => tarefa.completed).length;
  const tarefasPendentes = tarefas.filter((tarefa) => !tarefa.completed).length;

  // =================================
  // FILTRAGEM DA LISTA
  // =================================

  const tarefasFiltradas = tarefas.filter((tarefa) => {
    if (filtro === "concluidas") return tarefa.completed;
    if (filtro === "pendentes") return !tarefa.completed;
    return true;
  });

  function mensagemListaVazia() {
    if (filtro === "concluidas") return "Nenhuma tarefa concluída.";
    if (filtro === "pendentes") return "Nenhuma tarefa pendente.";
    return "Nenhuma tarefa cadastrada.";
  }

  // =================================
  // CADASTRAR TAREFA
  // =================================

  async function adicionarTarefa() {
    if (!titulo.trim()) {
      Alert.alert("Atenção", "Digite uma tarefa.");
      return;
    }

    try {
      setSalvando(true);

      const novaTarefa = await criarTarefa({
        title: titulo.trim(),
        completed: false,
        userId: 1,
      });

      // A API de demonstração não persiste os registros no servidor.
      // Atualizamos a lista localmente e garantimos um id unico local
      // para que o total aumente corretamente ao cadastrar várias tarefas.
      const idExiste = tarefas.some((item) => item.id === novaTarefa.id);
      const tarefaParaLista = idExiste
        ? { ...novaTarefa, id: Date.now() }
        : novaTarefa;

      setTarefas((lista) => [...lista, tarefaParaLista]);

      setTitulo("");

      Alert.alert("Sucesso", "Tarefa cadastrada!");
    } catch (error) {
      console.error(error);

      Alert.alert("Erro", "Não foi possível cadastrar.");
    } finally {
      setSalvando(false);
    }
  }

  // =================================
  // EDITAR TAREFA (PUT)
  // =================================

  async function salvarEdicao(item) {
    if (!tituloEdicao.trim()) {
      Alert.alert("Atenção", "Digite um título.");
      return;
    }

    try {
      setSalvando(true);

      const tarefaAtualizada = await atualizarTarefa(item.id, {
        userId: item.userId,
        id: item.id,
        title: tituloEdicao.trim(),
        completed: item.completed,
      });

      setTarefas((lista) =>
        lista.map((tarefa) =>
          tarefa.id === item.id ? { ...tarefa, ...tarefaAtualizada } : tarefa,
        ),
      );

      setEditandoId(null);
      setTituloEdicao("");

      Alert.alert("Sucesso", "Tarefa atualizada!");
    } catch (error) {
      console.error(error);

      Alert.alert("Erro", "Não foi possível atualizar.");
    } finally {
      setSalvando(false);
    }
  }

  // =================================
  // ALTERAR STATUS (PATCH)
  // =================================

  async function alternarStatus(item) {
    try {
      const novoStatus = !item.completed;

      await atualizarStatusTarefa(item.id, novoStatus);

      setTarefas((lista) =>
        lista.map((tarefa) =>
          tarefa.id === item.id ? { ...tarefa, completed: novoStatus } : tarefa,
        ),
      );
    } catch (error) {
      console.error(error);

      Alert.alert("Erro", "Não foi possível alterar o status.");
    }
  }

  // =================================
  // EXCLUIR TAREFA (DELETE)
  // =================================

  function confirmarExclusao(item) {
    Alert.alert("Excluir tarefa", "Deseja realmente excluir esta tarefa?", [
      {
        text: "Cancelar",
        style: "cancel",
      },
      {
        text: "Excluir",
        style: "destructive",
        onPress: () => removerTarefa(item),
      },
    ]);
  }

  async function removerTarefa(item) {
    try {
      await excluirTarefa(item.id);

      setTarefas((lista) => lista.filter((tarefa) => tarefa.id !== item.id));

      Alert.alert("Sucesso", "Tarefa excluída!");
    } catch (error) {
      console.error(error);

      Alert.alert("Erro", "Não foi possível excluir.");
    }
  }

  // =================================
  // INTERFACE DE CADA TAREFA
  // =================================

  function renderizarTarefa({ item }) {
    const editando = editandoId === item.id;

    return (
      <View
        style={{
          backgroundColor: "#FFFFFF",
          padding: 15,
          borderRadius: 12,
          marginBottom: 12,
        }}
      >
        {editando ? (
          <TextInput
            value={tituloEdicao}
            onChangeText={setTituloEdicao}
            placeholder="Novo título"
            style={{
              borderWidth: 1,
              borderColor: "#CBD5E1",
              borderRadius: 8,
              padding: 10,
              marginBottom: 10,
            }}
          />
        ) : (
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: item.completed ? "#16A34A" : "#1E293B",
              textDecorationLine: item.completed ? "line-through" : "none",
            }}
          >
            {item.title}
          </Text>
        )}

        <Text
          style={{
            color: "#64748B",
            marginTop: 5,
          }}
        >
          {item.completed ? "Concluída" : "Pendente"}
        </Text>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            marginTop: 12,
            gap: 8,
          }}
        >
          <Pressable
            onPress={() => alternarStatus(item)}
            style={{
              backgroundColor: "#2563EB",
              padding: 9,
              borderRadius: 7,
            }}
          >
            <Text style={{ color: "#FFFFFF" }}>
              {item.completed ? "Reabrir" : "Concluir"}
            </Text>
          </Pressable>

          {editando ? (
            <Pressable
              disabled={salvando}
              onPress={() => salvarEdicao(item)}
              style={{
                backgroundColor: "#16A34A",
                padding: 9,
                borderRadius: 7,
              }}
            >
              <Text style={{ color: "#FFFFFF" }}>Salvar</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => {
                setEditandoId(item.id);
                setTituloEdicao(item.title);
              }}
              style={{
                backgroundColor: "#D97706",
                padding: 9,
                borderRadius: 7,
              }}
            >
              <Text style={{ color: "#FFFFFF" }}>Editar</Text>
            </Pressable>
          )}

          <Pressable
            onPress={() => confirmarExclusao(item)}
            style={{
              backgroundColor: "#DC2626",
              padding: 9,
              borderRadius: 7,
            }}
          >
            <Text style={{ color: "#FFFFFF" }}>Excluir</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // =================================
  // TELA PRINCIPAL
  // =================================

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#F1F5F9",
        padding: 15,
      }}
    >
      <Text
        style={{
          fontSize: 25,
          fontWeight: "bold",
          color: "#1E3A8A",
          marginBottom: 15,
        }}
      >
        Gerenciador de Tarefas
      </Text>

      {/* DASHBOARD DE PRODUTIVIDADE */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 15,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            padding: 12,
            borderRadius: 10,
            marginRight: 8,
            alignItems: "center",
            borderTopWidth: 4,
            borderTopColor: "#2563EB",
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: "bold", color: "#2563EB" }}>
            {totalTarefas}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: "#475569",
              marginTop: 4,
              textAlign: "center",
            }}
          >
            Total
          </Text>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            padding: 12,
            borderRadius: 10,
            marginRight: 8,
            alignItems: "center",
            borderTopWidth: 4,
            borderTopColor: "#16A34A",
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: "bold", color: "#16A34A" }}>
            {tarefasConcluidas}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: "#475569",
              marginTop: 4,
              textAlign: "center",
            }}
          >
            Concluídas
          </Text>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            padding: 12,
            borderRadius: 10,
            alignItems: "center",
            borderTopWidth: 4,
            borderTopColor: "#D97706",
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: "bold", color: "#D97706" }}>
            {tarefasPendentes}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: "#475569",
              marginTop: 4,
              textAlign: "center",
            }}
          >
            Pendentes
          </Text>
        </View>
      </View>

      <TextInput
        value={titulo}
        onChangeText={setTitulo}
        placeholder="Digite uma nova tarefa..."
        style={{
          backgroundColor: "#FFFFFF",
          borderWidth: 1,
          borderColor: "#CBD5E1",
          borderRadius: 10,
          padding: 13,
          marginBottom: 10,
        }}
      />

      <Pressable
        disabled={salvando}
        onPress={adicionarTarefa}
        style={{
          backgroundColor: "#2563EB",
          padding: 14,
          borderRadius: 10,
          alignItems: "center",
          marginBottom: 15,
        }}
      >
        <Text
          style={{
            color: "#FFFFFF",
            fontWeight: "bold",
          }}
        >
          {salvando ? "Enviando..." : "Cadastrar tarefa"}
        </Text>
      </Pressable>

      {/* BOTOES DE FILTRO */}
      <View
        style={{
          flexDirection: "row",
          marginBottom: 15,
          gap: 8,
        }}
      >
        <Pressable
          onPress={() => setFiltro("todas")}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: "center",
            backgroundColor: filtro === "todas" ? "#2563EB" : "#E2E8F0",
            borderWidth: filtro === "todas" ? 2 : 1,
            borderColor: filtro === "todas" ? "#1D4ED8" : "#CBD5E1",
          }}
        >
          <Text
            style={{
              fontWeight: "bold",
              fontSize: 12,
              color: filtro === "todas" ? "#FFFFFF" : "#475569",
            }}
          >
            TODAS
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setFiltro("concluidas")}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: "center",
            backgroundColor: filtro === "concluidas" ? "#16A34A" : "#E2E8F0",
            borderWidth: filtro === "concluidas" ? 2 : 1,
            borderColor: filtro === "concluidas" ? "#15803D" : "#CBD5E1",
          }}
        >
          <Text
            style={{
              fontWeight: "bold",
              fontSize: 12,
              color: filtro === "concluidas" ? "#FFFFFF" : "#475569",
            }}
          >
            CONCLUÍDAS
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setFiltro("pendentes")}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: "center",
            backgroundColor: filtro === "pendentes" ? "#D97706" : "#E2E8F0",
            borderWidth: filtro === "pendentes" ? 2 : 1,
            borderColor: filtro === "pendentes" ? "#B45309" : "#CBD5E1",
          }}
        >
          <Text
            style={{
              fontWeight: "bold",
              fontSize: 12,
              color: filtro === "pendentes" ? "#FFFFFF" : "#475569",
            }}
          >
            PENDENTES
          </Text>
        </Pressable>
      </View>

      <Text
        style={{
          fontSize: 18,
          fontWeight: "bold",
          marginBottom: 12,
          color: "#1E293B",
        }}
      >
        Minhas tarefas ({tarefasFiltradas.length})
      </Text>

      {carregando ? (
        <ActivityIndicator size="large" color="#2563EB" />
      ) : erro !== "" ? (
        <Text style={{ color: "red" }}>{erro}</Text>
      ) : (
        <FlatList
          data={tarefasFiltradas}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarTarefa}
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => {
                setAtualizando(true);
                carregarTarefas();
              }}
            />
          }
          ListEmptyComponent={
            <Text style={{ color: "#64748B", textAlign: "center", marginTop: 20 }}>
              {mensagemListaVazia()}
            </Text>
          }
        />
      )}
    </View>
  );
}
