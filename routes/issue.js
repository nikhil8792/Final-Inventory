// routes/issue.js
const express = require('express');
const router = express.Router();
const controller = require('../controllers/issueController');


//app.use(express.json()); 
//app.use(express.urlencoded({ extended: true })); 


router.get('/', controller.issueForm);
router.post('/submit', controller.submitIssue);
router.get('/logs', controller.viewLogs);
router.post('/change-size', controller.changeIssuedSize);  

module.exports = router;
