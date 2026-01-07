// controllers/employeeController.js
const db = require('../models/db');

exports.manageEmployees = async (req, res) => {
  const orgId = req.session.org_id;
  const [employees] = await db.query('SELECT * FROM employees WHERE org_id = ?', [orgId]);
  res.render('org/manage-employees', { employees });
};

exports.addEmployee = async (req, res) => {
  const { name } = req.body;
  const orgId = req.session.org_id;
  await db.query('INSERT INTO employees (name, org_id) VALUES (?, ?)', [name, orgId]);
  res.redirect('/employees');
};

exports.deleteEmployee = async (req, res) => {
  const { id } = req.params;
  await db.query('DELETE FROM employees WHERE id = ?', [id]);
  res.redirect('/employees');
};

// 🔧 Show edit form
exports.showEditForm = async (req, res) => {
  const { id } = req.params;
  const [[employee]] = await db.query('SELECT * FROM employees WHERE id = ?', [id]);
  res.render('org/edit-employee', { employee });
};

// 🔧 Update employee
exports.updateEmployee = async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  await db.query('UPDATE employees SET name = ? WHERE id = ?', [name, id]);
  res.redirect('/employees');
};
