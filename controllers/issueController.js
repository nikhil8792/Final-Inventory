const db = require('../models/db');

// Show Issue Form
exports.issueForm = async (req, res) => {
  const orgId = req.session.org_id;
  if (!orgId) return res.redirect('/');

  const [employees] = await db.query('SELECT * FROM employees WHERE org_id = ?', [orgId]);

  const [variants] = await db.query(`
    SELECT
      v.id, c.name AS category, sc.name AS subcategory,
      g.label AS gender, s.label AS size,
      IFNULL(st.quantity, 0) AS stock_qty
    FROM variants v
    JOIN categories c ON v.category_id = c.id
    LEFT JOIN subcategories sc ON v.subcategory_id = sc.id
    LEFT JOIN genders g ON v.gender_id = g.id
    LEFT JOIN sizes s ON v.size_id = s.id
    LEFT JOIN stock st ON v.id = st.variant_id
    WHERE c.org_id = ?
    ORDER BY c.name, sc.name, g.label, s.label
  `, [orgId]);

  const groupedVariants = {};
  variants.forEach(v => {
    const cat = v.category;
    const sub = v.subcategory || 'General';
    if (!groupedVariants[cat]) groupedVariants[cat] = {};
    if (!groupedVariants[cat][sub]) groupedVariants[cat][sub] = [];
    groupedVariants[cat][sub].push(v);
  });

  res.render('org/issue-form', { employees, groupedVariants });
};

// Submit Issue
exports.submitIssue = async (req, res) => {
  const { employee_id, issued_date } = req.body;
  const DATE = issued_date;
  const orgId = req.session.org_id;

  const [allVariants] = await db.query(`
    SELECT v.id FROM variants v
    JOIN categories c ON v.category_id = c.id
    WHERE c.org_id = ?
  `, [orgId]);

  const variantMap = {};
  allVariants.forEach(v => variantMap[v.id] = 0);

  Object.entries(req.body)
    .filter(([key]) => key.startsWith('variant_'))
    .forEach(([key, qty]) => {
      const id = key.split('_')[1];
      variantMap[id] = parseInt(qty);
    });

  for (const [variant_id, qty] of Object.entries(variantMap)) {
    const [existing] = await db.query(`
      SELECT * FROM issue_logs
      WHERE employee_id = ? AND variant_id = ? AND DATE = ? AND status IN ('issued', 'changed')
    `, [employee_id, variant_id, DATE]);

    const [stock] = await db.query(`SELECT quantity FROM stock WHERE variant_id = ?`, [variant_id]);

    if (qty > 0 && stock.length && stock[0].quantity >= qty) {
      if (!existing.length) {
        await db.query(`UPDATE stock SET quantity = quantity - ? WHERE variant_id = ?`, [qty, variant_id]);

        await db.query(`
          INSERT INTO issue_logs (employee_id, variant_id, quantity, status, DATE)
          VALUES (?, ?, ?, 'issued', ?)
        `, [employee_id, variant_id, qty, DATE]);
      }
    } else {
      const [notIssued] = await db.query(`
        SELECT * FROM issue_logs
        WHERE employee_id = ? AND variant_id = ? AND DATE = ? AND status = 'not issued'
      `, [employee_id, variant_id, DATE]);

      if (!notIssued.length) {
        await db.query(`
          INSERT INTO issue_logs (employee_id, variant_id, quantity, status, DATE)
          VALUES (?, ?, 0, 'not issued', ?)
        `, [employee_id, variant_id, DATE]);
      }
    }
  }

  res.redirect('/issue/logs');
};

// Change Issued Size
exports.changeIssuedSize = async (req, res) => {
  const { employee_id, old_variant_id, new_variant_id, date } = req.body;

  // Convert to MySQL format YYYY-MM-DD
  const rawDate = new Date(date);
  const yyyy = rawDate.getFullYear();
  const mm = String(rawDate.getMonth() + 1).padStart(2, '0');
  const dd = String(rawDate.getDate()).padStart(2, '0');
  const formattedDate = `${yyyy}-${mm}-${dd}`;

  const [[log]] = await db.query(`
    SELECT quantity FROM issue_logs
    WHERE employee_id = ? AND variant_id = ? AND DATE = ? AND status = 'issued'
  `, [employee_id, old_variant_id, formattedDate]);

  if (!log) return res.redirect('/issue/logs');

  const quantity = log.quantity;

  // Add quantity back to old stock
  await db.query(`UPDATE stock SET quantity = quantity + ? WHERE variant_id = ?`, [quantity, old_variant_id]);

  // Check stock of new variant
  const [[newStock]] = await db.query(`SELECT quantity FROM stock WHERE variant_id = ?`, [new_variant_id]);

  if (!newStock || newStock.quantity < quantity) {
    return res.send("Insufficient stock in selected size.");
  }

  // Subtract from new stock
  await db.query(`UPDATE stock SET quantity = quantity - ? WHERE variant_id = ?`, [quantity, new_variant_id]);

  // Mark old as not issued
  await db.query(`
    UPDATE issue_logs SET status = 'not issued'
    WHERE employee_id = ? AND variant_id = ? AND DATE = ?
  `, [employee_id, old_variant_id, formattedDate]);

  // Insert new entry as issued
  await db.query(`
    INSERT INTO issue_logs (employee_id, variant_id, quantity, status, DATE)
    VALUES (?, ?, ?, 'issued', ?)
  `, [employee_id, new_variant_id, quantity, formattedDate]);

  res.redirect('/issue/logs');
};


// View Logs
exports.viewLogs = async (req, res) => {
  const orgId = req.session.org_id;
  if (!orgId) return res.redirect('/');

  const [rawLogs] = await db.query(`
    SELECT 
      il.id, il.DATE,
      il.variant_id,
      il.employee_id,
      e.name AS employee_name,
      c.name AS category,
      sc.name AS subcategory,
      g.label AS gender,
      s.label AS size,
      il.quantity,
      il.status
    FROM issue_logs il
    JOIN employees e ON il.employee_id = e.id
    JOIN variants v ON il.variant_id = v.id
    JOIN categories c ON v.category_id = c.id
    LEFT JOIN subcategories sc ON v.subcategory_id = sc.id
    LEFT JOIN genders g ON v.gender_id = g.id
    LEFT JOIN sizes s ON v.size_id = s.id
    WHERE e.org_id = ?
    ORDER BY il.DATE DESC
  `, [orgId]);

  // Step 1: For each employee + variant → choose "issued" if exists, else latest "not issued"
  const latestPerVariant = new Map();

  rawLogs.forEach(row => {
    const key = `${row.employee_id}_${row.variant_id}`;
    const existing = latestPerVariant.get(key);

    // If already have "issued", skip "not issued"
    if (existing && existing.status === 'issued') return;

    // Prefer "issued" even if older
    if (row.status === 'issued') {
      latestPerVariant.set(key, row);
    } else if (!existing) {
      // Only set "not issued" if no entry yet
      latestPerVariant.set(key, row);
    }
  });

  // Step 2: Group by employee
  const grouped = {};
  latestPerVariant.forEach(row => {
    const empId = row.employee_id;

    if (!grouped[empId]) {
      grouped[empId] = {
        employee_name: row.employee_name,
        DATE: row.DATE,
        items: []
      };
    }

    // Update latest date for display
    if (new Date(row.DATE) > new Date(grouped[empId].DATE)) {
      grouped[empId].DATE = row.DATE;
    }

    grouped[empId].items.push({
      id: row.id,
      variant_id: row.variant_id,
      employee_id: row.employee_id,
      category: row.category,
      subcategory: row.subcategory,
      gender: row.gender,
      size: row.size,
      quantity: row.quantity,
      status: row.status
    });
  });

  const logs = Object.values(grouped).sort((a, b) => new Date(b.DATE) - new Date(a.DATE));

  // Step 3: For change-size dropdowns
  const [allSizes] = await db.query(`
    SELECT 
      v.id AS variant_id,
      c.name AS category,
      sc.name AS subcategory,
      g.label AS gender,
      s.label AS size
    FROM variants v
    JOIN categories c ON v.category_id = c.id
    LEFT JOIN subcategories sc ON v.subcategory_id = sc.id
    LEFT JOIN genders g ON v.gender_id = g.id
    LEFT JOIN sizes s ON v.size_id = s.id
    WHERE c.org_id = ?
  `, [orgId]);

  res.render('org/issue-logs', { logs, allSizes });
};
