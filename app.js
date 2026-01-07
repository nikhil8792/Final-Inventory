const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');

const app = express();

// ====== EJS Setup ======
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ====== Middleware ======
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());  
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'inventory_secret_key',
  resave: false,
  saveUninitialized: true
}));

// ====== Routes ======
const indexRoutes = require('./routes/index');
app.use('/', indexRoutes);



//Category routes
const categoryRoutes=require('./routes/categories');
app.use('/categories',categoryRoutes);



// ✅ Merged route for subcategory, variants, stock
const stockRoutes = require('./routes/stock');
app.use('/stock', stockRoutes);

//Issue routes
const issueRoutes = require('./routes/issue');
app.use('/issue', issueRoutes);

//Issue employeeeroutes
const employeesRoutes=require('./routes/employees');
app.use('/employees',employeesRoutes);


// ====== Server Start ======
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ Server started: http://localhost:${PORT}`);
});
