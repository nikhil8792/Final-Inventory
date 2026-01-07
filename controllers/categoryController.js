const db = require('../models/db');

// View all categories
exports.viewCategories = async (req, res) => {
  const orgId = req.session.org_id;
  if (!orgId) return res.redirect('/');

  const [categories] = await db.query('SELECT * FROM categories WHERE org_id = ?', [orgId]);

  res.render('org/categories', {
    categories,
    message: req.session.message || null,
    editMode: false,
    editData: null
  });

  delete req.session.message;
};

// GET Edit Category Form
exports.getEditCategory = async (req, res) => {
  const orgId = req.session.org_id;
  const { id } = req.params;

  if (!orgId) return res.redirect('/');

  const [[editData]] = await db.query('SELECT * FROM categories WHERE id = ? AND org_id = ?', [id, orgId]);
  const [categories] = await db.query('SELECT * FROM categories WHERE org_id = ?', [orgId]);

  res.render('org/categories', {
    categories,
    message: req.session.message || null,
    editMode: true,
    editData
  });

  delete req.session.message;
};

// POST Add Category
exports.addCategory = async (req, res) => {
  const orgId = req.session.org_id;
  const { name } = req.body;

  if (!orgId || !name) return res.redirect('/categories');

  await db.query('INSERT INTO categories (org_id, name) VALUES (?, ?)', [orgId, name]);

  req.session.message = 'Category added successfully.';
  res.redirect('/categories');
};

// POST Edit Category
exports.updateCategory = async (req, res) => {
  const { id, name } = req.body;
  const orgId = req.session.org_id;

  if (!id || !name || !orgId) return res.redirect('/categories');

  await db.query('UPDATE categories SET name = ? WHERE id = ? AND org_id = ?', [name, id, orgId]);

  req.session.message = 'Category updated successfully.';
  res.redirect('/categories');
};

// POST Delete Category
exports.deleteCategory = async (req, res) => {
  const { id } = req.params;

  await db.query('DELETE FROM categories WHERE id = ?', [id]);

  req.session.message = 'Category deleted successfully.';
  res.redirect('/categories');
};
