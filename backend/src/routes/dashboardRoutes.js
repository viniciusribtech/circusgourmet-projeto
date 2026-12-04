const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// Rotas de leitura (GET)
router.get('/dashboard', dashboardController.getDashboard);
router.get('/health', dashboardController.getHealth);



module.exports = router;