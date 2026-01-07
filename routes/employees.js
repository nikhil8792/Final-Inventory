// routes/employees.js
const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');

// Existing
router.get('/', employeeController.manageEmployees);
router.post('/add', employeeController.addEmployee);
router.post('/delete/:id', employeeController.deleteEmployee);

// 🔧 Add this route to show the edit form
router.get('/edit/:id', employeeController.showEditForm);

// 🔧 Add this route to handle the form submission
router.post('/edit/:id', employeeController.updateEmployee);

module.exports = router;
