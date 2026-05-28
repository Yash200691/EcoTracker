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
const { getSuggestions } = require("./suggestions");
const { spawn } = require("child_process");
const cors = require('cors');
const fs = require('fs');

// Database connection
mongoose.connect('mongodb://localhost:27017/eco_auth', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Middleware setup
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'eco_secret_key',
  resave: false,
  saveUninitialized: false
}));
app.use(flash());

// User model
const User = mongoose.model('User', new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  credits: { type: Number, default: 100 },
  rewardsRedeemed: [{ type: String }],
  tasks: [{
    title: String,
    done: Boolean,
    createdAt: { type: Date, default: Date.now }
  }]
}));

// Flash messages middleware
app.use((req, res, next) => {
  res.locals.flash = req.flash();
  res.locals.user = req.session.user;
  next();
});

// Green tips array
const greenTips = [
  "💡 Reduce your energy consumption by switching to energy-efficient appliances and turning off lights when not in use.",
  "🌍 To reduce your carbon footprint, consider using public transport or switching to electric vehicles.",
  "🚰 Save water by fixing leaks and using water-efficient appliances like low-flow showers.",
  "♻️ Recycle paper, plastic, and metal waste to reduce landfill use and promote sustainability.",
  "🛍️ Reduce single-use plastic by using reusable bags, bottles, and containers.",
  "🌳 Plant trees or support reforestation efforts to help improve air quality and provide habitats for wildlife.",
  "🌱 Embrace a sustainable lifestyle by making eco-friendly choices in your daily life, such as buying local and reducing waste.",
  "🍽️ Reduce food waste by planning meals and using leftovers creatively.",
  "🚶‍♂️ Walk or cycle instead of using your car for short trips to save energy and reduce emissions.",
  "🌾 Grow your own vegetables and herbs to reduce the carbon footprint associated with food production and transportation.",
  "🌞 Install solar panels to power your home and reduce reliance on non-renewable energy sources.",
  "🌿 Choose organic products to support eco-friendly farming practices and reduce chemical pesticide use.",
  "💧 Install rainwater harvesting systems to collect water for irrigation and reduce water consumption.",
  "🍃 Support eco-friendly businesses and products that promote sustainability and environmental stewardship.",
  "🌎 Educate yourself and others about environmental issues to create a more informed and proactive community.",
  "📚 Read books or watch documentaries about sustainability to stay inspired and learn new eco-friendly practices.",
  "🐦 Create a bird-friendly garden to support local wildlife and enhance biodiversity.",
  "🌍 Choose eco-friendly packaging when shopping to reduce waste and environmental impact.",
  "🏡 Consider building an energy-efficient home or retrofitting your current home to improve energy conservation.",
  "🎋 Use bamboo products, which are fast-growing and sustainable alternatives to traditional materials.",
  "📦 Opt for second-hand or upcycled furniture to reduce waste and promote the circular economy.",
  "🌸 Support local farmers' markets and businesses to reduce the carbon footprint of food transportation.",
  "🚶‍♀️ Reduce your reliance on plastic bags by switching to reusable cloth bags when shopping.",
  "🌼 Grow wildflowers or install a pollinator-friendly garden to support bees and other important pollinators.",
  "🖨️ Go paperless or use recycled paper to reduce deforestation and waste.",
  "⚡ Use energy-efficient lighting such as LED bulbs to reduce electricity consumption.",
  "📱 Reduce your e-waste by recycling old electronics or donating them to a responsible organization.",
  "🧴 Choose natural and non-toxic cleaning products to minimize pollution and improve indoor air quality.",
  "🏞️ Spend time in nature to reconnect with the environment and gain perspective on sustainability.",
  "🎒 Use a backpack made from recycled or sustainable materials to reduce your environmental footprint.",
  "👕 Choose clothing made from organic cotton, hemp, or other sustainable fabrics.",
  "🌅 Unplug devices when not in use to save electricity and reduce your carbon footprint.",
  "🍃 Install energy-efficient windows to help regulate indoor temperatures and reduce energy consumption.",
  "🛏️ Use eco-friendly bedding and linens made from organic or sustainably sourced materials.",
  "🖥️ Avoid printing documents unless absolutely necessary to reduce paper waste.",
  "🏕️ Choose eco-friendly camping gear and leave no trace when enjoying the outdoors.",
  "🌪️ Prepare for climate change by supporting policies that promote renewable energy and environmental conservation.",
  "🧃 Opt for reusable water bottles and containers instead of single-use plastic bottles.",
  "🚉 Travel by train or bus instead of flying to reduce carbon emissions.",
  "🌍 Donate to environmental organizations that support wildlife conservation and climate action.",
  "🦠 Support wildlife protection efforts to help preserve biodiversity and protect endangered species.",
  "🍂 Plant a garden with native plants to support local ecosystems and reduce the need for chemical fertilizers.",
  "🏙️ Advocate for more green spaces in urban areas to improve air quality and community well-being.",
  "🌽 Choose plant-based meals to reduce the environmental impact of animal farming.",
  "🧑‍🤝‍🧑 Collaborate with others in your community to organize sustainability initiatives like clean-up events or tree planting.",
  "📍 Use a map or GPS app to plan the most fuel-efficient route before traveling by car.",
  "🧑‍🏫 Teach others about the importance of sustainability in their daily lives.",
  "🎁 Choose sustainable gift-wrapping options like reusable fabric wraps or recycled paper.",
  "🏡 Consider using a smart thermostat to optimize heating and cooling in your home.",
  "🚯 Pick up litter when you see it in public spaces to help keep the environment clean.",
  "🌷 Support eco-friendly gardening by choosing native plants and avoiding harmful pesticides.",
  "🐝 Avoid using harmful chemicals in your garden that can harm pollinators like bees and butterflies."  // ... (keep all your existing green tips)
];

// Routes
app.post('/chat', (req, res) => {
  const tip = greenTips[Math.floor(Math.random() * greenTips.length)];
  res.json({ reply: `🌱 Here's a green tip: ${tip}` });
});

app.get("/get-news", (req, res) => {
  const query = req.query.q || "environment";

  execFile("python", [path.join(__dirname, "newsFetcher.py"), query], (error, stdout) => {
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

// Serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Tasks API
app.get('/api/tasks', (req, res) => {
  try {
    const tasks = JSON.parse(fs.readFileSync(path.join(__dirname, 'tasks.json'), 'utf-8'));
    res.json(tasks);
  } catch (err) {
    console.error("Error reading tasks:", err);
    res.status(500).json({ error: "Could not load tasks" });
  }
});

app.get('/api/leaderboard', (req, res) => {
  try {
    const leaderboard = JSON.parse(fs.readFileSync(path.join(__dirname, 'leaderboard.json'), 'utf-8'));
    res.json(leaderboard);
  } catch (err) {
    console.error("Error reading leaderboard:", err);
    res.status(500).json({ error: "Could not load leaderboard" });
  }
});

app.post('/api/complete', (req, res) => {
  try {
    const { taskId } = req.body;
    let tasks = JSON.parse(fs.readFileSync(path.join(__dirname, 'tasks.json'), 'utf-8'));
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    
    const pointsEarned = !task.completed ? (task.points || 50) : 0;
    tasks = tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    
    fs.writeFileSync(path.join(__dirname, 'tasks.json'), JSON.stringify(tasks, null, 2));
    
    if (pointsEarned > 0) {
      let leaderboard = JSON.parse(fs.readFileSync(path.join(__dirname, 'leaderboard.json'), 'utf-8'));
      const userIndex = leaderboard.findIndex(user => user.name === "You");
      
      if (userIndex !== -1) {
        leaderboard[userIndex].points += pointsEarned;
        leaderboard.sort((a, b) => b.points - a.points);
        leaderboard = leaderboard.map((user, index) => ({
          ...user,
          rank: index + 1
        }));
        
        fs.writeFileSync(path.join(__dirname, 'leaderboard.json'), JSON.stringify(leaderboard, null, 2));
      }
    }
    
    res.json({ 
      success: true, 
      pointsEarned,
      taskCompleted: task.completed
    });
  } catch (err) {
    console.error("Error completing task:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post('/api/refresh-tasks', (req, res) => {
  const python = spawn('python', [path.join(__dirname, 'ml_task.py')]);
  
  python.stderr.on('data', (data) => {
    console.error(`Python script error: ${data}`);
  });
  
  python.on('close', (code) => {
    if (code !== 0) {
      return res.status(500).json({ 
        refreshed: false, 
        error: "Error generating new tasks" 
      });
    }
    
    try {
      const tasks = JSON.parse(fs.readFileSync(path.join(__dirname, 'tasks.json'), 'utf-8'));
      const fixedTasks = tasks.map(task => ({
        ...task,
        completed: false
      }));
      
      fs.writeFileSync(path.join(__dirname, 'tasks.json'), JSON.stringify(fixedTasks, null, 2));
      
      res.json({ 
        refreshed: true,
        taskCount: fixedTasks.length
      });
    } catch (err) {
      console.error("Error refreshing tasks:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });
});

app.get('/api/user-stats', (req, res) => {
  try {
    const leaderboard = JSON.parse(fs.readFileSync(path.join(__dirname, 'leaderboard.json'), 'utf-8'));
    const userStats = leaderboard.find(user => user.name === "You") || { points: 0 };
    
    const tasks = JSON.parse(fs.readFileSync(path.join(__dirname, 'tasks.json'), 'utf-8'));
    const completedCount = tasks.filter(task => task.completed).length;
    
    res.json({
      points: userStats.points,
      completedTasks: completedCount,
      totalTasks: tasks.length
    });
  } catch (err) {
    console.error("Error getting user stats:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Task management routes
app.get('/tasks', async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  try {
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
  } catch (err) {
    console.error("Error loading tasks:", err);
    req.flash('error', 'Error loading tasks');
    res.redirect('/dashboard');
  }
});

app.post('/tasks', async (req, res) => {
  try {
    const user = await User.findById(req.session.user._id);
    user.tasks.push({ title: req.body.title, done: false });
    await user.save();
    res.redirect('/tasks');
  } catch (err) {
    console.error("Error adding task:", err);
    req.flash('error', 'Error adding task');
    res.redirect('/tasks');
  }
});

app.post('/tasks/done', async (req, res) => {
  try {
    const user = await User.findById(req.session.user._id);
    const task = user.tasks.id(req.body.taskId);
    if (task) task.done = true;
    await user.save();
    res.redirect('/tasks');
  } catch (err) {
    console.error("Error marking task done:", err);
    req.flash('error', 'Error marking task done');
    res.redirect('/tasks');
  }
});

// Auth routes
app.get('/login', (req, res) => res.render('login'));

app.post('/login', async (req, res) => {
  try {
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
  } catch (err) {
    console.error("Login error:", err);
    req.flash('error', 'Login failed');
    res.redirect('/login');
  }
});

app.get('/signup', (req, res) => res.render('signup'));

app.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hash });
    req.flash('success', 'Signup successful. Please log in.');
    res.redirect('/login');
  } catch (err) {
    console.error("Signup error:", err);
    req.flash('error', 'Email already registered');
    res.redirect('/signup');
  }
});

app.get('/dashboard', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('home', { name: req.session.user.name });
});

app.get("/profile", (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const emission = req.query.emission || 0;
  const totalCredits = 70;
  res.render("profile", { emission, totalCredits });
});

app.get('/calculate', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('calculate');
});

app.post("/calculate", (req, res) => {
  const { electricity, car, meat } = req.body;
  console.log(`Calculate request: electricity=${electricity}, car=${car}, meat=${meat}`);
  
  const py = spawn("python", [
    path.join(__dirname, "predictor.py"),
    electricity,
    car,
    meat,
  ]);
  
  let result = "";
  let error = "";

  py.stdout.on("data", (data) => {
    result += data.toString();
  });

  py.stderr.on("data", (data) => {
    error += data.toString();
  });

  py.on("close", (code) => {
    if (code !== 0) {
      return res.json({ error: "Python script error: " + error });
    }

    try {
      const cleanResult = result.trim().replace(/[^0-9.]/g, '');
      const emission = parseFloat(cleanResult);
      
      if (isNaN(emission)) {
        const fallbackEmission = 0.5 * electricity + 0.3 * car + 5 * meat;
        const suggestions = getSuggestions(electricity, car, meat);
        return res.json({ 
          emission: parseFloat(fallbackEmission.toFixed(2)), 
          suggestions,
          warning: "Used fallback calculation"
        });
      }
      
      const suggestions = getSuggestions(electricity, car, meat);
      res.json({ emission, suggestions });
    } catch (e) {
      const fallbackEmission = 0.5 * electricity + 0.3 * car + 5 * meat;
      const suggestions = getSuggestions(electricity, car, meat);
      res.json({ 
        emission: parseFloat(fallbackEmission.toFixed(2)), 
        suggestions,
        warning: "Used fallback calculation due to error"
      });
    }
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.get('/news', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('news');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

app.listen(3000, () => console.log('Server running at http://localhost:3000'));