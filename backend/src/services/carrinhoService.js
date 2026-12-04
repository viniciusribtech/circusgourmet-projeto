const pool = require('../database/connection');

const BUFFER_MINUTOS = 60; // intervalo entre eventos para deslocamento/montagem

// ---------------------------------------------------------------------------
// Helpers de janela de horário (sem colunas extras no banco)
// ---------------------------------------------------------------------------

// Recebe um evento com data_evento 'YYYY-MM-DD' e horários 'HH:MM'
// e devolve a janela em ms, já com o buffer aplicado nas duas pontas.
function janelaDoEvento(evento) {
    const inicio = new Date(`${evento.data_evento}T${evento.horario_inicio}:00`);
    const fim    = new Date(`${evento.data_evento}T${evento.horario_fim}:00`);
    // Evento que vira a madrugada (ex.: 22:00 -> 02:00)
    if (evento.horario_fim < evento.horario_inicio) fim.setDate(fim.getDate() + 1);
    return {
        inicio: inicio.getTime() - BUFFER_MINUTOS * 60000,
        fim:    fim.getTime()    + BUFFER_MINUTOS * 60000,
    };
}

function haConflito(janelaA, janelaB) {
    return janelaA.inicio < janelaB.fim && janelaA.fim > janelaB.inicio;
}

// ---------------------------------------------------------------------------
// CRUD existente
// ---------------------------------------------------------------------------

// 1. Listar todos os carrinhos
async function listarCarrinhos() {
    try {
        const query = `
            SELECT *
            FROM Carrinho
            ORDER BY id_carrinho DESC
        `;

        const [rows] = await pool.query(query);

        return rows;

    } catch (erro) {
        console.error("Erro ao listar carrinhos:", erro);
        throw erro;
    }
}


// 2. Buscar carrinhos por ID ou tipo de base
async function buscarCarrinhos(termo) {
    try {
        const query = `
            SELECT *
            FROM Carrinho
            WHERE tipo_base LIKE ?
               OR CAST(id_carrinho AS CHAR) LIKE ?
            ORDER BY id_carrinho DESC
        `;

        const wildcard = `%${termo}%`;

        const [rows] = await pool.query(query, [
            wildcard,
            wildcard
        ]);

        return rows;

    } catch (erro) {
        console.error("Erro ao buscar carrinhos:", erro);
        throw erro;
    }
}


// 3. Cadastrar carrinho
async function cadastrarCarrinho(dados) {
    const { tipo_base, capacidade, ativo } = dados;

    const capacidadeNumero = Number(capacidade);

    // Validar campos obrigatórios
    if (
        !tipo_base ||
        !tipo_base.trim() ||
        capacidade === undefined ||
        capacidade === null ||
        capacidade === '' ||
        ativo === undefined ||
        ativo === null
    ) {
        throw new Error("Preencha todos os campos obrigatórios!");
    }

    // Validar tamanho do tipo de base
    if (tipo_base.trim().length > 20) {
        throw new Error("O tipo de base deve ter no máximo 20 caracteres!");
    }

    // Validar capacidade
    if (
        !Number.isInteger(capacidadeNumero) ||
        capacidadeNumero <= 0 ||
        capacidadeNumero > 65535
    ) {
        throw new Error("Informe uma capacidade válida!");
    }

    // Validar disponibilidade
    if (typeof ativo !== 'boolean' && ativo !== 0 && ativo !== 1) {
        throw new Error("O campo ativo deve ser verdadeiro ou falso!");
    }

    try {
        const query = `
            INSERT INTO Carrinho (tipo_base, capacidade, ativo)
            VALUES (?, ?, ?)
        `;

        const [resultado] = await pool.query(query, [
            tipo_base.trim(),
            capacidadeNumero,
            ativo
        ]);

        return {
            id_carrinho: resultado.insertId,
            tipo_base: tipo_base.trim(),
            capacidade: capacidadeNumero,
            ativo: Boolean(ativo)
        };

    } catch (erro) {
        console.error("Erro ao cadastrar carrinho:", erro);
        throw erro;
    }
}


// 4. Atualizar carrinho
async function atualizarCarrinho(id, dados) {
    const idCarrinho = Number(id);

    const { tipo_base, capacidade, ativo } = dados;

    const capacidadeNumero = Number(capacidade);

    // Validar ID
    if (!Number.isInteger(idCarrinho) || idCarrinho <= 0) {
        throw new Error("ID do carrinho inválido!");
    }

    // Validar campos obrigatórios
    if (
        !tipo_base ||
        !tipo_base.trim() ||
        capacidade === undefined ||
        capacidade === null ||
        capacidade === '' ||
        ativo === undefined ||
        ativo === null
    ) {
        throw new Error("Preencha todos os campos obrigatórios!");
    }

    if (tipo_base.trim().length > 20) {
        throw new Error("O tipo de base deve ter no máximo 20 caracteres!");
    }

    if (
        !Number.isInteger(capacidadeNumero) ||
        capacidadeNumero <= 0 ||
        capacidadeNumero > 65535
    ) {
        throw new Error("Informe uma capacidade válida!");
    }

    if (typeof ativo !== 'boolean' && ativo !== 0 && ativo !== 1) {
        throw new Error("O campo ativo deve ser verdadeiro ou falso!");
    }

    try {
        // Verificar se o carrinho existe
        const [carrinhos] = await pool.query(
            'SELECT id_carrinho FROM Carrinho WHERE id_carrinho = ?',
            [idCarrinho]
        );

        if (carrinhos.length === 0) {
            throw new Error("Carrinho não encontrado!");
        }

        const query = `
            UPDATE Carrinho
            SET tipo_base = ?, capacidade = ?, ativo = ?
            WHERE id_carrinho = ?
        `;

        await pool.query(query, [
            tipo_base.trim(),
            capacidadeNumero,
            ativo,
            idCarrinho
        ]);

        return {
            id_carrinho: idCarrinho,
            tipo_base: tipo_base.trim(),
            capacidade: capacidadeNumero,
            ativo: Boolean(ativo)
        };

    } catch (erro) {
        console.error("Erro ao atualizar carrinho:", erro);
        throw erro;
    }
}


// 5. Excluir carrinho
async function excluirCarrinho(id) {
    const idCarrinho = Number(id);

    if (!Number.isInteger(idCarrinho) || idCarrinho <= 0) {
        throw new Error("ID do carrinho inválido!");
    }

    try {
        // Verificar se o carrinho está vinculado a algum evento
        const queryEventos = `
            SELECT COUNT(*) AS total
            FROM EVENTO_CARRINHO
            WHERE FK_Carrinho_id_carrinho = ?
        `;

        const [eventos] = await pool.query(queryEventos, [idCarrinho]);

        if (eventos[0].total > 0) {
            throw new Error(
                "Não é possível excluir este carrinho porque ele está vinculado a um evento!"
            );
        }

        // Excluir carrinho
        const [resultado] = await pool.query(
            'DELETE FROM Carrinho WHERE id_carrinho = ?',
            [idCarrinho]
        );

        if (resultado.affectedRows === 0) {
            throw new Error("Carrinho não encontrado!");
        }

        return {
            mensagem: "Carrinho excluído com sucesso!"
        };

    } catch (erro) {
        console.error("Erro ao excluir carrinho:", erro);
        throw erro;
    }
}


// ---------------------------------------------------------------------------
// Alocação manual de carrinho a evento
// ---------------------------------------------------------------------------

// Eventos futuros que PODEM receber este carrinho (sem conflito de horário).
async function listarEventosDisponiveisParaCarrinho(idCarrinho) {
    const id = Number(idCarrinho);
    if (!Number.isInteger(id) || id <= 0) throw new Error('ID do carrinho inválido.');

    const [[carrinho]] = await pool.query(
        'SELECT id_carrinho, ativo FROM Carrinho WHERE id_carrinho = ?', [id]
    );
    if (!carrinho) throw new Error('Carrinho não encontrado.');
    if (!carrinho.ativo) throw new Error('Carrinho inativo não pode ser alocado.');

    // Eventos futuros não cancelados
    const [eventos] = await pool.query(`
        SELECT e.id_evento, e.nome_evento,
               DATE_FORMAT(e.data_evento, '%Y-%m-%d') AS data_evento,
               TIME_FORMAT(e.horario_inicio, '%H:%i') AS horario_inicio,
               TIME_FORMAT(e.horario_fim, '%H:%i') AS horario_fim,
               e.status, e.n_convidados, e.local,
               cid.nome AS nome_cidade, cli.nome AS nome_cliente
        FROM Evento e
        LEFT JOIN Cidade cid ON cid.id_cidade = e.fk_Cidade_id_cidade
        LEFT JOIN Cliente cli ON cli.id_cliente = e.fk_Cliente_id_cliente
        WHERE e.status <> 'Cancelado'
          AND e.data_evento >= CURDATE()
        ORDER BY e.data_evento, e.horario_inicio
    `);

    // Eventos já alocados a este carrinho (para checar conflito)
    const [alocados] = await pool.query(`
        SELECT e.id_evento,
               DATE_FORMAT(e.data_evento, '%Y-%m-%d') AS data_evento,
               TIME_FORMAT(e.horario_inicio, '%H:%i') AS horario_inicio,
               TIME_FORMAT(e.horario_fim, '%H:%i') AS horario_fim
        FROM EVENTO_CARRINHO ec
        JOIN Evento e ON e.id_evento = ec.FK_Evento_id_evento
        WHERE ec.FK_Carrinho_id_carrinho = ?
          AND e.status <> 'Cancelado'
    `, [id]);

    const idsAlocados = new Set(alocados.map(a => a.id_evento));
    const janelasOcupadas = alocados.map(janelaDoEvento);

    return eventos.filter(ev => {
        if (idsAlocados.has(ev.id_evento)) return false; // já alocado
        const janela = janelaDoEvento(ev);
        return !janelasOcupadas.some(j => haConflito(janela, j));
    });
}

// Eventos já alocados a este carrinho
async function listarEventosDoCarrinho(idCarrinho) {
    const id = Number(idCarrinho);
    if (!Number.isInteger(id) || id <= 0) throw new Error('ID do carrinho inválido.');

    const [rows] = await pool.query(`
        SELECT e.id_evento, e.nome_evento,
               DATE_FORMAT(e.data_evento, '%Y-%m-%d') AS data_evento,
               TIME_FORMAT(e.horario_inicio, '%H:%i') AS horario_inicio,
               TIME_FORMAT(e.horario_fim, '%H:%i') AS horario_fim,
               e.status, e.local,
               cid.nome AS nome_cidade, cli.nome AS nome_cliente
        FROM EVENTO_CARRINHO ec
        JOIN Evento e ON e.id_evento = ec.FK_Evento_id_evento
        LEFT JOIN Cidade cid ON cid.id_cidade = e.fk_Cidade_id_cidade
        LEFT JOIN Cliente cli ON cli.id_cliente = e.fk_Cliente_id_cliente
        WHERE ec.FK_Carrinho_id_carrinho = ?
          AND e.status <> 'Cancelado'
        ORDER BY e.data_evento, e.horario_inicio
    `, [id]);
    return rows;
}

// Aloca o carrinho ao evento, revalidando conflito dentro de transação.
async function alocarCarrinhoEvento(idCarrinho, idEvento) {
    const cId = Number(idCarrinho);
    const eId = Number(idEvento);
    if (!Number.isInteger(cId) || cId <= 0) throw new Error('ID do carrinho inválido.');
    if (!Number.isInteger(eId) || eId <= 0) throw new Error('ID do evento inválido.');

    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();

        const [[carrinho]] = await conexao.query(
            'SELECT id_carrinho, tipo_base, ativo FROM Carrinho WHERE id_carrinho = ? FOR UPDATE',
            [cId]
        );
        if (!carrinho) throw new Error('Carrinho não encontrado.');
        if (!carrinho.ativo) throw new Error('Carrinho inativo não pode ser alocado.');

        const [[evento]] = await conexao.query(`
            SELECT id_evento, n_convidados,
                   DATE_FORMAT(data_evento, '%Y-%m-%d') AS data_evento,
                   TIME_FORMAT(horario_inicio, '%H:%i') AS horario_inicio,
                   TIME_FORMAT(horario_fim, '%H:%i') AS horario_fim,
                   status
            FROM Evento WHERE id_evento = ? FOR UPDATE
        `, [eId]);
        if (!evento) throw new Error('Evento não encontrado.');
        if (evento.status === 'Cancelado') {
            throw new Error('Não é possível alocar carrinho a um evento cancelado.');
        }

        // Já alocado?
        const [[existe]] = await conexao.query(
            `SELECT 1 FROM EVENTO_CARRINHO
             WHERE FK_Carrinho_id_carrinho = ? AND FK_Evento_id_evento = ?`,
            [cId, eId]
        );
        if (existe) throw new Error('Este carrinho já está alocado a este evento.');

        // Conflito com outros eventos do mesmo carrinho
        const [outros] = await conexao.query(`
            SELECT e.id_evento,
                   DATE_FORMAT(e.data_evento, '%Y-%m-%d') AS data_evento,
                   TIME_FORMAT(e.horario_inicio, '%H:%i') AS horario_inicio,
                   TIME_FORMAT(e.horario_fim, '%H:%i') AS horario_fim
            FROM EVENTO_CARRINHO ec
            JOIN Evento e ON e.id_evento = ec.FK_Evento_id_evento
            WHERE ec.FK_Carrinho_id_carrinho = ?
              AND e.status <> 'Cancelado'
              AND e.id_evento <> ?
        `, [cId, eId]);

        const janelaNova = janelaDoEvento(evento);
        for (const outro of outros) {
            if (haConflito(janelaNova, janelaDoEvento(outro))) {
                throw new Error(
                    `Conflito de horário com o evento #${outro.id_evento} ` +
                    `(${outro.data_evento} ${outro.horario_inicio}–${outro.horario_fim}).`
                );
            }
        }

        await conexao.query(
            `INSERT INTO EVENTO_CARRINHO (FK_Evento_id_evento, FK_Carrinho_id_carrinho)
             VALUES (?, ?)`,
            [eId, cId]
        );

        await conexao.commit();
        return { mensagem: 'Carrinho alocado com sucesso!', id_carrinho: cId, id_evento: eId };
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

async function desalocarCarrinhoEvento(idCarrinho, idEvento) {
    const cId = Number(idCarrinho);
    const eId = Number(idEvento);
    if (!Number.isInteger(cId) || cId <= 0) throw new Error('ID do carrinho inválido.');
    if (!Number.isInteger(eId) || eId <= 0) throw new Error('ID do evento inválido.');

    const [resultado] = await pool.query(
        `DELETE FROM EVENTO_CARRINHO
         WHERE FK_Carrinho_id_carrinho = ? AND FK_Evento_id_evento = ?`,
        [cId, eId]
    );
    if (resultado.affectedRows === 0) throw new Error('Alocação não encontrada.');
    return { mensagem: 'Carrinho removido do evento com sucesso!' };
}


module.exports = {
    listarCarrinhos,
    buscarCarrinhos,
    cadastrarCarrinho,
    atualizarCarrinho,
    excluirCarrinho,
    listarEventosDisponiveisParaCarrinho,
    listarEventosDoCarrinho,
    alocarCarrinhoEvento,
    desalocarCarrinhoEvento
};