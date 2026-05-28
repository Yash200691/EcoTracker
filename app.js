const express = require('express');
const mongoose = require('mongoose');
const { exec } = require('child_process');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');
const { execFile } = require("child_process");
const app = express();


mongoose.connect('mongodb://localhost:27017/eco_auth', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});


const User = mongoose.model('User', new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    credits: { type: Number, default: 100 }, 
    rewardsRedeemed: [{ type: String }]   ,
    tasks: [{
        title: String,
        done: Boolean,
        createdAt: { type: Date, default: Date.now }
      }]
        
  }));

app.use(bodyParser.json());
app.use(express.static('public'));
app.use(express.static(path.join(__dirname, "../public")));
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'eco_secret_key',
  resave: false,
  saveUninitialized: false
}));
app.use(flash());

app.use((req, res, next) => {
  res.locals.flash = req.flash();
  res.locals.user = req.session.user;
  next();
});

app.post('/chat', (req, res) => {
  const userMessage = req.body.message;

  // Call Python script with user message as argument
  exec(`python3 model/predict.py "${userMessage}"`, (error, stdout, stderr) => {
    if (error) {
      console.error(`Error: ${error.message}`);
      return res.json({ reply: "Oops! Something went wrong processing your message." });
    }
    if (stderr) {
      console.error(`Stderr: ${stderr}`);
    }
    return res.json({ reply: stdout.trim() });
  });
});

app.get("/get-news", (req, res) => {
  const query = req.query.q || "environment";

  execFile("python", ["newsFetcher.py", query], { cwd: __dirname },(error, stdout) => {
    if (error) {
      console.error("Python script error:", error.message);
      return res.status(500).json({ error: "Python script execution failed." });
    }

    try {
      const data = JSON.parse(stdout);
      res.json(data);
    } catch (e) {
      console.error("JSON parsing error:", e.message);
      res.status(500).json({ error: "Invalid JSON from Python script." });
    }
  });
});
  // Show To-Do Page
app.get('/tasks', async (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    const user = await User.findById(req.session.user._id);
    const today = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 7);
  
    const weeklyDone = user.tasks.filter(task =>
      task.done && task.createdAt > weekAgo
    );
  
    res.render('tasks', {
      tasks: user.tasks.sort((a, b) => b.createdAt - a.createdAt),
      weeklyDone,
      user
    });
  });
  
  // Add New Task
  app.post('/tasks', async (req, res) => {
    const user = await User.findById(req.session.user._id);
    user.tasks.push({ title: req.body.title, done: false });
    await user.save();
    res.redirect('/tasks');
  });
  
  // Mark Task as Done
  app.post('/tasks/done', async (req, res) => {
    const user = await User.findById(req.session.user._id);
    const task = user.tasks.id(req.body.taskId);
    if (task) task.done = true;
    await user.save();
    res.redirect('/tasks');
  });

app.get('/', (req, res) => res.redirect('/login'));

app.get('/login', (req, res) => res.render('login'));
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (user && await bcrypt.compare(password, user.password)) {
    req.session.user = user;
    req.flash('success', 'Login successful');
    res.redirect('/dashboard');
  } else {
    req.flash('error', 'Invalid email or password');
    res.redirect('/login');
  }
});

app.get('/signup', (req, res) => res.render('signup'));
app.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  const hash = await bcrypt.hash(password, 10);

  try {
    await User.create({ name, email, password: hash });
    req.flash('success', 'Signup successful. Please log in.');
    res.redirect('/login');
  } catch (err) {
    req.flash('error', 'Email already registered');
    res.redirect('/signup');
  }
});

app.get('/dashboard', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('home', { name: req.session.user.name });
});
app.get('/profile', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('profile', { name: req.session.user.name });
});


app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.listen(3000, () => console.log('Server running at http://localhost:3000'));
