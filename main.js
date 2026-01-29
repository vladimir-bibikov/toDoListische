class Task {
    constructor(id, text, priority='medium', timeLimitHours) {
        this.id = id;
        this.text = text;
        this.priority = priority;
        this.completed = false;
        this.createdAt = new Date();
        this.timeLimitHours = parseFloat(timeLimitHours);
        this.deadLine = new Date(this.createdAt.getTime() + (this.timeLimitHours * 60 * 60 * 1000));
        this.timeLeft = Math.ceil((this.deadLine - new Date()) / (1000 * 60));
        this.isOverdue = false;
        this.isEditing = false;
        this.updateTime();
    }

    toggleComplete() {
        this.completed = !this.completed;
        if (this.completed) {
            this.isOverdue = false;
        }
    }

    updateText(newText) {
        this.text = newText;
    }

    updatePriority(newPriority) {
        this.priority = newPriority;
    }

    updateTime() {
        const now = new Date();
        this.timeLeft = Math.ceil((this.deadLine - now) / (1000 * 60));
        this.isOverdue = this.timeLeft < 0 && !this.completed;

        if (this.timeLeft < 60 && !this.completed) {
            this.priority = '1high';
        }

        return this.timeLeft;
    }
}

class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.nextId = 1;
        this.init();
    }

    init() {
        this.loadFromLocalStorage();
        this.bindEvents();
        this.startTimer();
        this.render();
    }

    startTimer() {
        setInterval(() => {
            this.updateAllTasksTime();
            this.render();
        }, 60000)
    }

    updateAllTasksTime() {
        this.tasks.forEach(task => task.updateTime());
        this.saveToLocalStorage();

    }

    bindEvents() {
       document.getElementById('addTask').addEventListener('click', () => this.addTask());
       
       document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            this.setFilter(e.target.dataset.filter);
            this.updateFilterButtons(e.target);
        })
       })
    }

    toggleTaskComplete(taskId) {
        const task = this.tasks.find(task => task.id === taskId);
        if (task) {
            task.toggleComplete();
            this.saveToLocalStorage();
            this.render();
        }
    }

    addTask() {
        const taskInput = document.getElementById('taskInput');
        const prioritySelect = document.getElementById('prioritySelect');
        const timeInput = document.getElementById('taskTime');

        const text = taskInput.value.trim();
        if (text === '') {
            return;
        }

        const timeLimit = parseFloat(timeInput.value);
        console.log(timeLimit);
        

        const task = new Task(this.nextId++, text, prioritySelect.value, timeLimit);
        this.tasks.push(task);
        console.log(this.tasks);
        

        taskInput.value = '';
        timeInput.value = '1'
        this.saveToLocalStorage();
        this.render();
    }

    sortTasks() {
        this.tasks.sort((a, b) => a.priority[0] - b.priority[0]);
    }

    editTask(taskID) {
        const task = this.tasks.find(task => task.id === taskID);
        if (task && !task.completed) {
            this.tasks.forEach(t => t.isEditing = false);
            task.isEditing = true;
            this.render()
        }
    }

    saveTaskText(taskID) {
        const task = this.tasks.find(task => task.id === taskID);
        if (task) {
            const text = document.querySelector('.edit-input').value.trim();
            if (text === '') {
                alert('Нужен текст!!!');
                return;
            }

            task.text = text;
            task.isEditing = false;
            this.saveToLocalStorage();
            this.render();
        }
    }

    cancelEditing(taskID) {
        const task = this.tasks.find(task => task.id === taskID);
        if (task) {
            task.isEditing = false;
            this.render();
        }
    }
    
    deleteTask(taskId) {
        this.tasks = this.tasks.filter(task => task.id !== taskId);
        this.saveToLocalStorage();
        this.render();
    }

    render() {
        this.sortTasks();
        const taskList = document.getElementById('taskList');
        const filteredTasks = this.getFilteredTasks();

        if(filteredTasks.length === 0) {
            taskList.innerHTML = '<p class="no-tasks">Задачи не найдены</p>'
        } else {
            taskList.innerHTML = filteredTasks.map(task => task.isEditing && !task.completed ? `
            <div class="task-item edit ${task.priority.slice(1)} ${task.isOverdue ? 'overdue' : " "}">
                <input class="edit-input" type="text" value="${task.text}">
                <div>
                <button class='save-edit-btn' onclick='taskManager.saveTaskText(${task.id})'>
                Сохранить
                </button>
                <button class='cancel-edit-btn' onclick='taskManager.cancelEditing(${task.id})'>
                Отменить
                </button>
                </div>
            </div>
            ` : `
            <div class="task-item ${task.completed ? 'completed' : ''} ${task.priority.slice(1)} ${task.isOverdue ? 'overdue' : ''}">
                <input
                    type='checkbox'
                    class='task-checkbox'
                    ${task.completed ? 'checked' : ''}
                    onChange = taskManager.toggleTaskComplete(${task.id})
                >
                <span class='task-text'>${task.text}</span>
                <span class='task-priority'>${this.getPriorityText(task.priority)}</span>
                <span class='task-date'>${task.createdAt.getDate()}/${task.createdAt.getMonth() < 10 ? '0' + (task.createdAt.getMonth() + 1) : task.createdAt.getMonth() + 1} ${task.createdAt.getHours()}:${task.createdAt.getMinutes() < 10 ? '0' + task.createdAt.getMinutes() : task.createdAt.getMinutes()}</span>
                <span class='task-timeleft'>${task.timeLeft}</span>
                
                <div class='task-actions'>
                    <img src='images/8.png' width='30' class='edit-btn' onclick='taskManager.editTask(${task.id})'>
                       
                    <button class='delete-btn' onclick='taskManager.deleteTask(${task.id})'>
                        Удалить
                    </button>
                </div>

            </div>    
            `).join('');
        }

        this.updateStats();
        this.updateAllTasksTime()
    }

    saveToLocalStorage() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
        localStorage.setItem('nextId', this.nextId.toString());
        
    }

    loadFromLocalStorage() {
        const savedTasks = localStorage.getItem('tasks');
        const savedNextId = localStorage.getItem('nextId');

        if (savedTasks) {
            this.tasks = JSON.parse(savedTasks).map(taskData => {
                const task = new Task(taskData.id, taskData.text, taskData.priority, taskData.timeLimitHours);
                task.completed = taskData.completed;
                task.createdAt = new Date(taskData.createdAt);
                task.deadLine = new Date(taskData.deadLine);
                task.updateTime()
                return task;
            });
        }

        if (savedNextId) {
            this.nextId = +savedNextId;
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        this.render()
    }

    updateFilterButtons(activeButton) {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        activeButton.classList.add('active');
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'pending':
                return this.tasks.filter(task => !task.completed);
            case 'completed':
                return this.tasks.filter(task => task.completed);
            case 'overdue':
                return this.tasks.filter(task => task.isOverdue);
            default:
                return this.tasks;
        }
    }

    getStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;
        const overdue = this.tasks.filter(task => task.isOverdue).length;

        console.log({ total, completed, pending });
        return { total, completed, pending, overdue };
        
    }

    updateStats() {
        const stats = this.getStats();
        document.getElementById('totalTasks').textContent = stats.total;
        document.getElementById('completedTasks').textContent = stats.completed;
        document.getElementById('pendingTasks').textContent = stats.pending;
        document.getElementById('overdueTasks').textContent = stats.overdue;
    }

    getPriorityText(priority) {
        const priorities = {
            '3low': 'Низкий',
            '2medium': 'Средний',
            '1high': 'Высокий',
        }

        return priorities[priority];
    }
}



const taskManager = new TaskManager();

