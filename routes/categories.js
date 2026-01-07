const express = require('express');
const router = express.Router();
const controller = require('../controllers/categoryController');

router.get('/', controller.viewCategories);
router.get('/edit/:id', controller.getEditCategory);

router.post('/add', controller.addCategory);
router.post('/edit', controller.updateCategory);
router.post('/delete/:id', controller.deleteCategory);

module.exports = router;
