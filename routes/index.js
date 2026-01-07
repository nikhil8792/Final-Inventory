// routes/index.js
const express = require('express');
const router = express.Router();
const db = require('../models/db'); // ✅ Required for DB queries

const controller = require('../controllers/orgController');

// Initial Home Page: Org selection
router.get('/', controller.showOrgSelect);
router.post('/set-org', controller.setOrg);

// Show dashboard for selected org
router.get('/dashboard', controller.showDashboard);

// Back to Select Page with orgs list
router.get('/select', async (req, res) => {
  const [orgs] = await db.query('SELECT * FROM organizations');
  res.render('org/select', { orgs });
});

module.exports = router;
