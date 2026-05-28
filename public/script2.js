// Global state
let userPoints = 0;
let tasks = [];
let leaderboard = [];

async function loadUserStats() {
  try {
    const res = await fetch('/api/user-stats');
    const stats = await res.json();
    
    document.getElementById('userPoints').textContent = stats.points;
    document.getElementById('completedTasks').textContent = stats.completedTasks;
    document.getElementById('totalTasks').textContent = stats.totalTasks;
    
    userPoints = stats.points;
  } catch (error) {
    console.error('Error loading user stats:', error);
    // Use default values if API fails
    document.getElementById('userPoints').textContent = userPoints;
    document.getElementById('completedTasks').textContent = '0';
    document.getElementById('totalTasks').textContent = '0';
  }
}

async function loadTasks() {
  try {
    const res = await fetch('/api/tasks');
    tasks = await res.json();
    renderTasks(tasks);
    
    // Update task completion stats
    const completedCount = tasks.filter(task => task.completed).length;
    document.getElementById('completedTasks').textContent = completedCount;
    document.getElementById('totalTasks').textContent = tasks.length;
  } catch (error) {
    console.error('Error loading tasks:', error);
    // If API fails, show sample data for demonstration
    renderSampleTasks();
  }
}

async function loadLeaderboard() {
  try {
    const res = await fetch('/api/leaderboard');
    leaderboard = await res.json();
    renderLeaderboard(leaderboard);
  } catch (error) {
    console.error('Error loading leaderboard:', error);
    // Use sample leaderboard data if API fails
    renderSampleLeaderboard();
  }
}

function renderTasks(tasks) {
  const taskList = document.getElementById('taskList');
  taskList.innerHTML = '';
  
  if (tasks.length === 0) {
    renderSampleTasks();
    return;
  }
  
  tasks.forEach(task => {
    const li = createTaskElement(task);
    taskList.appendChild(li);
  });
}

function renderSampleTasks() {
  const sampleTasks = [
    {
      id: 1,
      title: "Reduce Plastic Bags",
      description: "Carry a cloth bag instead of using plastic bags today.",
      completed: true,
      points: 50,
      icon: "♻"
    },
    {
      id: 2, 
      title: "Recycle Bottles",
      description: "Recycle at least 3 plastic bottles.",
      completed: true,
      points: 30,
      icon: "🍾"
    },
    {
      id: 3,
      title: "Use Public Transport",
      description: "Take a bus or train instead of your car today.",
      completed: true,
      points: 80,
      icon: "🚌"
    }
  ];
  
  const taskList = document.getElementById('taskList');
  taskList.innerHTML = '';
  
  sampleTasks.forEach(task => {
    const li = createTaskElement(task);
    taskList.appendChild(li);
  });
}

function renderSampleLeaderboard() {
  const sampleLeaderboard = [
    { rank: 1, name: "EcoWarrior123", points: 300 },
    { rank: 2, name: "GreenQueen", points: 240 },
    { rank: 3, name: "SustainHero", points: 200 },
    { rank: 4, name: "You", points: userPoints }
  ];
  
  renderLeaderboard(sampleLeaderboard);
}

function renderLeaderboard(leaderboardData) {
  const leaderboardBody = document.getElementById('leaderboardBody');
  leaderboardBody.innerHTML = '';
  
  leaderboardData.forEach((user, index) => {
    const rank = user.rank || index + 1;
    const badge = getBadgeByPoints(user.points);
    
    const tr = document.createElement('tr');
    if (user.name === 'You') {
      tr.className = 'current-user';
    }
    
    tr.innerHTML = `
      <td>${rank}</td>
      <td>${user.name}</td>
      <td>${user.points}</td>
      <td><span class="badge badge-${badge.class}">${badge.icon} ${badge.name}</span></td>
    `;
    
    leaderboardBody.appendChild(tr);
  });
}

function getBadgeByPoints(points) {
  if (points >= 300) return { name: 'Platinum', icon: '🌟', class: 'platinum' };
  if (points >= 200) return { name: 'Gold', icon: '🥇', class: 'gold' };
  if (points >= 100) return { name: 'Silver', icon: '🥈', class: 'silver' };
  if (points >= 50) return { name: 'Bronze', icon: '🥉', class: 'bronze' };
  return { name: 'Starter', icon: '🎯', class: 'starter' };
}

function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = 'task-item';
  li.dataset.id = task.id;
  
  // Determine icon based on task title if not provided
  const icon = task.icon || getIconForTask(task.title);
  const points = task.points || 50;
  
  li.innerHTML = `
    <div class="task-header">
      <div class="task-icon">${icon}</div>
      <div>
        <h3 class="task-title">${task.title}</h3>
        <p class="task-description">${task.description || ''}</p>
        ${task.completed 
          ? <div class="task-completed">Completed ✓</div> 
          : `<button class="complete-button" onclick="toggleTask(${task.id})">
              Mark as completed
            </button>`
        }
      </div>
    </div>
    <div class="task-points">${points} pts</div>
  `;
  
  return li;
}

function getIconForTask(title) {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('plastic')) return '♻';
  if (titleLower.includes('recycle')) return '🍾';
  if (titleLower.includes('transport')) return '🚌';
  if (titleLower.includes('water')) return '💧';
  if (titleLower.includes('energy')) return '💡';
  if (titleLower.includes('plant')) return '🌱';
  if (titleLower.includes('tree')) return '🌳';
  if (titleLower.includes('compost')) return '🍂';
  if (titleLower.includes('bag')) return '👜';
  if (titleLower.includes('local') || titleLower.includes('produce')) return '🥕';
  if (titleLower.includes('cold') || titleLower.includes('washing')) return '❄';
  if (titleLower.includes('cycle')) return '🚲';
  if (titleLower.includes('light')) return '💡';
  return '🌍'; // Default icon
}

function showPointsNotification(points) {
  const notification = document.getElementById('pointsNotification');
  document.getElementById('pointsEarned').textContent = `+${points}`;
  
  notification.classList.add('show');
  
  // Hide notification after 3 seconds
  setTimeout(() => {
    notification.classList.remove('show');
  }, 3000);
}

async function toggleTask(id) {
  try {
    const response = await fetch('/api/complete', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ taskId: id })
    });
    
    const result = await response.json();
    
    if (result.success) {
      // Update UI
      const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
      
      if (result.pointsEarned > 0) {
        // Show points notification
        showPointsNotification(result.pointsEarned);
        
        // Add completion animation
        taskElement.classList.add('task-complete-animation');
        setTimeout(() => {
          taskElement.classList.remove('task-complete-animation');
        }, 600);
        
        // Update user points
        userPoints += result.pointsEarned;
        document.getElementById('userPoints').textContent = userPoints;
        
        // Update completed tasks counter
        const completedTasks = parseInt(document.getElementById('completedTasks').textContent) + 1;
        document.getElementById('completedTasks').textContent = completedTasks;
      }
      
      // Reload data
      loadTasks();
      loadLeaderboard();
    }
  } catch (error) {
    console.error('Error toggling task:', error);
    
    // Simple UI update if API fails
    const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
    if (taskElement) {
      const completeButton = taskElement.querySelector('.complete-button');
      const taskHeader = taskElement.querySelector('.task-header > div:last-child');
      
      if (completeButton) {
        completeButton.remove();
        taskHeader.innerHTML += '<div class="task-completed">Completed ✓</div>';
        
        // Find the task in our local array and update it
        const taskIndex = tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
          const points = tasks[taskIndex].points || 50;
          tasks[taskIndex].completed = true;
          
          // Show points notification
          showPointsNotification(points);
          
          // Update user points locally
          userPoints += points;
          document.getElementById('userPoints').textContent = userPoints;
          
          // Update completed tasks counter
          const completedTasks = parseInt(document.getElementById('completedTasks').textContent) + 1;
          document.getElementById('completedTasks').textContent = completedTasks;
        }
      }
    }
  }
}

// Make toggleTask function globally accessible
window.toggleTask = toggleTask;

document.getElementById('refreshBtn').addEventListener('click', async () => {
  try {
    await fetch('/api/refresh-tasks', { method: 'POST' });
    loadTasks();
  } catch (error) {
    console.error('Error refreshing tasks:', error);
    // For demo purposes, just reload with sample data
    renderSampleTasks();
  }
});

function initializeApp() {
  loadUserStats();
  loadTasks();
  loadLeaderboard();
}

window.onload = initializeApp;