const express = require('express');
const router = express.Router();
const controller = require('../controllers/stockController');

// Stock Home (includes stock, subcategory, variant logic)
router.get('/', controller.viewStockPage);  // ✅ Fixed function name

// Stock operations
router.post('/update', controller.updateStock);

// Subcategory operations
router.post('/subcategory/add', controller.addSubcategory);
router.post('/subcategory/edit', controller.editSubcategory);
router.post('/subcategory/delete/:id', controller.deleteSubcategory);

// Variant operations
router.post('/variant/add', controller.addVariant);
router.post('/variant/edit', controller.editVariant);
router.post('/variant/delete/:id', controller.deleteVariant);

module.exports = router;
