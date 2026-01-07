const db = require('../models/db');

// Render Org Select Page
exports.showOrgSelect = async (req, res) => {
  const [orgs] = await db.query('SELECT * FROM organizations');
  res.render('org/select', { orgs });
};

// Handle Org Selection
exports.setOrg = async (req, res) => {
  const orgId = req.body.org_id;
  if (!orgId) return res.redirect('/');
  req.session.org_id = orgId;
  res.redirect('/dashboard');
};

// Dashboard Renderer (already correct)
// Dashboard Renderer (updated to fix false "sufficient" message)
exports.showDashboard = async (req, res) => {
  const orgId = req.session.org_id;
  if (!orgId) return res.redirect('/');

  const [[org]] = await db.query('SELECT * FROM organizations WHERE id = ?', [orgId]);
  const [productOptions] = [];

  const [lowStockItems] = await db.query(`
    SELECT 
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
    LEFT JOIN stock st ON v.id = st.variant_id
    WHERE c.org_id = ? AND IFNULL(st.quantity, 0) < 5
    ORDER BY c.name, sc.name, g.label, s.label
  `, [orgId]);

  // ✅ Add stock existence check
  const [[stockInfo]] = await db.query(`
    SELECT COUNT(*) AS count FROM stock
    JOIN variants v ON stock.variant_id = v.id
    JOIN categories c ON v.category_id = c.id
    WHERE c.org_id = ?
  `, [orgId]);

  const hasAnyStock = stockInfo.count > 0;

  res.render('org/dashboard', { org, productOptions, lowStockItems, hasAnyStock });
};
