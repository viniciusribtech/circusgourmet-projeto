const express = require('express');
const router = express.Router();

const carrinhoController = require('../controllers/carrinhoController');

// Listagem e busca
router.get('/carrinhos', carrinhoController.listarCarrinhos);
router.get('/carrinhos/buscar', carrinhoController.buscarCarrinhos);

// CRUD
router.post('/carrinhos', carrinhoController.cadastrarCarrinho);
router.put('/carrinhos/:id', carrinhoController.atualizarCarrinho);
router.delete('/carrinhos/:id', carrinhoController.excluirCarrinho);

// Alocação manual de carrinho a evento
// IMPORTANTE: as rotas mais específicas vêm antes de /carrinhos/:id
router.get('/carrinhos/:id/eventos-disponiveis', carrinhoController.eventosDisponiveis);
router.get('/carrinhos/:id/eventos',             carrinhoController.eventosDoCarrinho);
router.post('/carrinhos/:id/alocar',             carrinhoController.alocar);
router.delete('/carrinhos/:id/eventos/:idEvento', carrinhoController.desalocar);

module.exports = router;