# 📝 Task Master - Advanced To-Do List Application

A modern, feature-rich task management application with Firebase integration, user authentication, and real-time data synchronization. Built with vanilla JavaScript, HTML5, and CSS3.

![Version](https://img.shields.io/badge/version-3.0-blue)
![Firebase](https://img.shields.io/badge/Firebase-Integrated-orange)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Key Features

### 🔐 User Authentication
- **Email/Password Authentication** - Secure user accounts via Firebase Auth
- **User Profiles** - Personalized experience with profile management
- **Session Management** - Automatic login persistence
- **Password Reset** - Email-based password recovery
- **Secure Sign Out** - Clean session termination

### 🎯 Advanced Task Management
- **Create Tasks** - Add tasks with title, description, category, due date, and priority
- **Edit Tasks** - Modify any task details on the fly
- **Delete Tasks** - Remove tasks with confirmation
- **Complete Tasks** - Mark tasks as done with visual feedback
- **Archive Tasks** - Move completed tasks to archive for history
- **Duplicate Tasks** - Quickly create copies of existing tasks
- **Task Categories** - Organize with Personal, Work, Shopping, Health, and custom categories

### 📊 Real-Time Statistics Dashboard
Beautiful metrics cards showing:
- Total Tasks Count
- Active Tasks
- Completed Tasks
- Overdue Tasks (with warning indicators)
- High Priority Tasks
- Category Distribution
- Completion Rate

### 🔍 Powerful Search & Filter
- **Real-time Search** - Find tasks instantly by text content
- **Multi-Filter Options**:
  - All Tasks
  - Active Tasks
  - Completed Tasks
  - By Category (Personal, Work, Shopping, Health, etc.)
  - By Priority (High, Medium, Low)
  - Overdue Tasks

### 🎨 Smart Sorting
Sort your tasks by:
- **Priority** - High → Medium → Low
- **Due Date** - Earliest deadline first
- **Created Date** - Newest or oldest first
- **Alphabetical** - A → Z or Z → A
- **Category** - Group by category

### ☁️ Cloud Synchronization
- **Firebase Firestore** - Real-time cloud database
- **Automatic Sync** - Changes sync across all devices instantly
- **Offline Support** - Work offline, sync when back online
- **Data Persistence** - Never lose your tasks
- **Multi-Device Access** - Access from any device with your account

### 🎭 Themes & Customization
- **Light Mode** - Clean, bright interface
- **Dark Mode** - Easy on the eyes with modern gradients
- **Theme Persistence** - Your preference saved per user
- **Responsive Design** - Perfect on mobile, tablet, and desktop

### 🔔 Smart Notifications
Toast notifications for:
- Task operations (add, edit, delete, complete)
- Authentication events (login, logout, errors)
- Sync status updates
- Overdue task alerts
- Error messages with helpful hints

### ⚡ Bulk Operations
- **Delete All Completed** - Clean up finished tasks
- **Mark All Complete** - Finish all active tasks at once
- **Archive Completed** - Move done tasks to archive
- **Export Tasks** - Download your data as JSON
- **Import Tasks** - Upload tasks from JSON backup

### 🎯 Advanced Features
- **Drag & Drop** - Reorder tasks by dragging (coming soon)
- **Keyboard Shortcuts** - Quick actions for power users
- **Auto-save** - All changes saved instantly to cloud
- **Overdue Alerts** - Automatic checks and notifications
- **Task History** - View archived tasks anytime
- **User Settings** - Customize your experience
- **Responsive UI** - Smooth animations and transitions

## 🚀 Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, Edge)
- A Google account (for Firebase)
- Internet connection (for initial setup and sync)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Yashpatil95/task-master.git
   cd task-master
   ```

2. **Set up Firebase:**
   - Follow the detailed instructions in [FIREBASE_SETUP.md](FIREBASE_SETUP.md)
   - Create a Firebase project
   - Enable Authentication and Firestore
   - Copy `js/firebase-config.template.js` to `js/firebase-config.js`
   - Add your Firebase credentials

3. **Open the application:**
   - Simply open `index.html` in your web browser
   - Or use a local server:
     ```bash
     # Using Python
     python -m http.server 8000
     
     # Using Node.js
     npx http-server
     ```

4. **Create an account:**
   - Click "Sign Up" on the auth page
   - Enter your email and password
   - Start managing your tasks!

### First Time Use

1. **Sign Up/Login** - Create an account or sign in
2. **Add Your First Task** - Click "Add Task" and fill in the details
3. **Set Priority** - Choose Low, Medium, or High
4. **Add Due Date** - Optional - select a date for reminders
5. **Choose Category** - Personal, Work, Shopping, Health, or custom
6. **Complete Tasks** - Check the checkbox when done
7. **View Statistics** - Check your productivity metrics
8. **Explore Features** - Try filtering, sorting, and searching

## 📱 Responsive Design

The application works seamlessly on:
- 📱 **Mobile Phones** (320px+) - Touch-optimized interface
- 📱 **Tablets** (768px+) - Balanced layout
- 💻 **Desktops** (1024px+) - Full-featured experience
- 🖥️ **Large Screens** (1440px+) - Spacious layout

## 🎨 Color Coding

### Categories
- **Personal** - Light Blue (`#e1f5fe`)
- **Work** - Light Purple (`#f3e5f5`)
- **Shopping** - Light Green (`#e8f5e9`)
- **Health** - Light Pink (`#fce4ec`)
- **Custom** - Light Orange (`#fff3e0`)

### Priorities
- **High** - Red (`#ffebee`) with red badge
- **Medium** - Orange (`#fff3e0`) with orange badge
- **Low** - Green (`#e8f5e8`) with green badge

### Status Indicators
- **Overdue** - Bold red text with warning icon
- **Completed** - Strikethrough with reduced opacity
- **Active** - Normal display with full opacity

## 🔧 Technical Details

### Technologies Used
- **HTML5** - Semantic markup with accessibility features
- **CSS3** - Modern styling with CSS Grid, Flexbox, animations
- **Vanilla JavaScript** - ES6+ features, no frameworks
- **Firebase Authentication** - Secure user management
- **Cloud Firestore** - Real-time NoSQL database
- **Firebase SDK** - Version 9+ modular SDK
- **LocalStorage** - Offline data caching

### Architecture
```
Task Master/
├── index.html              # Main dashboard
├── auth.html              # Authentication page
├── archive.html           # Archived tasks view
├── categories.html        # Category management
├── settings.html          # User settings
├── statistics.html        # Analytics dashboard
├── css/
│   ├── style.css         # Main styles
│   ├── auth.css          # Authentication styles
│   ├── navigation.css    # Navigation components
│   └── user-profile.css  # Profile styles
├── js/
│   ├── firebase-config.js      # Firebase configuration (gitignored)
│   ├── firebase-config.template.js  # Template for setup
│   ├── auth.js           # Authentication logic
│   ├── home.js           # Dashboard functionality
│   ├── archive.js        # Archive management
│   ├── categories.js     # Category operations
│   ├── settings.js       # Settings management
│   ├── statistics.js     # Analytics calculations
│   └── shared.js         # Shared utilities
├── firebase.json          # Firebase configuration
├── firestore.rules       # Security rules
├── firestore.indexes.json # Database indexes
└── FIREBASE_SETUP.md     # Setup instructions
```

### Browser Support
- ✅ Chrome 90+ (recommended)
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Opera 76+

### Firebase Services Used
- **Firebase Authentication** - User management
- **Cloud Firestore** - Real-time database
- **Firebase Hosting** - Optional deployment
- **Firebase Security Rules** - Data protection

## 🔐 Security

### Data Protection
- **Authentication Required** - All data access requires login
- **User Isolation** - Users can only access their own tasks
- **Firestore Security Rules** - Server-side data validation
- **HTTPS Only** - Secure data transmission
- **No Credential Exposure** - Config file excluded from Git

### Security Rules
The application uses strict Firestore security rules:
```javascript
// Users can only read/write their own data
match /users/{userId} {
  allow read, write: if request.auth.uid == userId;
}

// Users can only access their own tasks
match /tasks/{taskId} {
  allow read, write: if resource.data.userId == request.auth.uid;
}
```

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + N` | Add new task |
| `Ctrl + F` | Focus search |
| `Ctrl + S` | Save settings |
| `Esc` | Close modals |

## 📋 Usage Examples

### Adding a Task
1. Click "Add Task" button
2. Enter task title (required)
3. Add description (optional)
4. Select category
5. Choose due date (optional)
6. Set priority level
7. Click "Save" - syncs to cloud instantly

### Managing Categories
1. Go to Categories page
2. View all your categories
3. Add custom categories
4. Edit or delete existing ones
5. See task count per category

### Viewing Statistics
1. Navigate to Statistics page
2. View real-time metrics
3. See completion rates
4. Track overdue tasks
5. Analyze productivity trends

### Archiving Tasks
1. Complete a task
2. Click "Archive" button
3. View archived tasks in Archive page
4. Restore or permanently delete

## 🐛 Troubleshooting

### Can't Sign In?
- Check your email and password
- Verify email is confirmed
- Try password reset
- Check internet connection

### Tasks Not Syncing?
- Check internet connection
- Verify you're signed in
- Check browser console for errors
- Try refreshing the page

### Firebase Errors?
- Verify Firebase configuration
- Check security rules are deployed
- Ensure Firestore is enabled
- Review [FIREBASE_SETUP.md](FIREBASE_SETUP.md)

### Offline Mode Issues?
- Clear browser cache
- Check if offline persistence is enabled
- Verify browser supports IndexedDB
- Try in incognito mode to test

## 🔮 Roadmap

### Upcoming Features
- [ ] Task templates for recurring tasks
- [ ] Subtasks and nested tasks
- [ ] Task notes with rich text
- [ ] Time tracking per task
- [ ] Task dependencies
- [ ] Collaboration features
- [ ] Calendar view
- [ ] Browser push notifications
- [ ] Mobile app (PWA)
- [ ] Dark mode improvements
- [ ] Export to PDF
- [ ] Task sharing
- [ ] Team workspaces

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- **Firebase** - Backend infrastructure and authentication
- **Google Fonts** - Typography (Poppins, Inter)
- **Font Awesome** - Icons (if used)
- **Modern CSS** - Gradient backgrounds and animations

## 📞 Support

For issues, questions, or suggestions:
1. Check [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for setup help
2. Review the troubleshooting section
3. Check browser console for errors
4. Open an issue on GitHub

## 🌟 Show Your Support

If you find this project helpful, please give it a ⭐️ on GitHub!

---

**Made with ❤️ using Vanilla JavaScript and Firebase**

*A modern task management solution with cloud synchronization!*
