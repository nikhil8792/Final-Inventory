// controllers/stockController.js
const db = require('../models/db');

exports.viewStockPage = async (req, res) => {
  const orgId = req.session.org_id;
  if (!orgId) return res.redirect('/');

  const [categories] = await db.query('SELECT * FROM categories WHERE org_id = ?', [orgId]);

  const [subcategories] = await db.query(`
    SELECT sc.id, sc.name, c.name AS category, sc.category_id
    FROM subcategories sc
    JOIN categories c ON sc.category_id = c.id
    WHERE c.org_id = ?
  `, [orgId]);

  const [genders] = await db.query('SELECT * FROM genders');
  const [sizes] = await db.query('SELECT * FROM sizes');

  const [variants] = await db.query(`
    SELECT 
      v.id, v.category_id, v.subcategory_id, v.gender_id, v.size_id,
      c.name AS category, sc.name AS subcategory, g.label AS gender, s.label AS size
    FROM variants v
    JOIN categories c ON v.category_id = c.id
    LEFT JOIN subcategories sc ON v.subcategory_id = sc.id
    LEFT JOIN genders g ON v.gender_id = g.id
    LEFT JOIN sizes s ON v.size_id = s.id
    WHERE c.org_id = ?
  `, [orgId]);

  const [stock] = await db.query(`
    SELECT 
      v.id AS variant_id,
      c.name AS category,
      sc.name AS subcategory,
      g.label AS gender,
      s.label AS size,
      IFNULL(st.quantity, 0) AS quantity
    FROM variants v
    JOIN categories c ON v.category_id = c.id
    LEFT JOIN subcategories sc ON v.subcategory_id = sc.id
    LEFT JOIN genders g ON v.gender_id = g.id
    LEFT JOIN sizes s ON v.size_id = s.id
    LEFT JOIN stock st ON st.variant_id = v.id
    WHERE c.org_id = ?
    ORDER BY c.name
  `, [orgId]);

  res.render('org/stock', {
    categories,
    subcategories,
    genders,
    sizes,
    variants,
    stockData: stock
  });
};

exports.addSubcategory = async (req, res) => {
  const { category_id, name } = req.body;
  if (!name || !category_id) return res.redirect('/stock');
  await db.query('INSERT INTO subcategories (category_id, name) VALUES (?, ?)', [category_id, name]);
  res.redirect('/stock');
};

exports.editSubcategory = async (req, res) => {
  const { id, name } = req.body;
  if (!id || !name) return res.redirect('/stock');
  await db.query('UPDATE subcategories SET name = ? WHERE id = ?', [name, id]);
  res.redirect('/stock');
};

exports.deleteSubcategory = async (req, res) => {
  const { id } = req.params;
  await db.query('DELETE FROM subcategories WHERE id = ?', [id]);
  res.redirect('/stock');
};

exports.addVariant = async (req, res) => {
  const { category_id, subcategory_id, gender_id, size_id } = req.body;
  const subcat = subcategory_id || null;
  const gender = gender_id || null;
  const size = size_id || null;

  const [exists] = await db.query(`
    SELECT * FROM variants WHERE category_id = ? AND 
      ((subcategory_id IS NULL AND ? IS NULL) OR subcategory_id = ?) AND
      ((gender_id IS NULL AND ? IS NULL) OR gender_id = ?) AND
      ((size_id IS NULL AND ? IS NULL) OR size_id = ?)
  `, [category_id, subcat, subcat, gender, gender, size, size]);

  if (!exists.length) {
    await db.query('INSERT INTO variants (category_id, subcategory_id, gender_id, size_id) VALUES (?, ?, ?, ?)', [category_id, subcat, gender, size]);
  }
  res.redirect('/stock');
};

exports.editVariant = async (req, res) => {
  const { id, category_id, subcategory_id, gender_id, size_id } = req.body;
  if (!id || !category_id) return res.redirect('/stock');
  await db.query(`
    UPDATE variants 
    SET category_id = ?, subcategory_id = ?, gender_id = ?, size_id = ? 
    WHERE id = ?
  `, [category_id, subcategory_id || null, gender_id || null, size_id || null, id]);
  res.redirect('/stock');
};

exports.deleteVariant = async (req, res) => {
  const { id } = req.params;
  await db.query('DELETE FROM variants WHERE id = ?', [id]);
  res.redirect('/stock');
};

exports.updateStock = async (req, res) => {
  const { variant_id, quantity, action } = req.body;
  const qty = parseInt(quantity);
  const [existing] = await db.query('SELECT * FROM stock WHERE variant_id = ?', [variant_id]);

  if (existing.length > 0) {
    let newQty = existing[0].quantity;
    if (action === 'add') newQty += qty;
    if (action === 'remove') newQty = Math.max(newQty - qty, 0);
    await db.query('UPDATE stock SET quantity = ? WHERE variant_id = ?', [newQty, variant_id]);
  } else if (action === 'add') {
    await db.query('INSERT INTO stock (variant_id, quantity) VALUES (?, ?)', [variant_id, qty]);
  }

  res.redirect('/stock');
};
