/**
 * Resume Builder Application
 * Main application file containing core functionality
 * Last Updated: 2025-12-18
 */

const express = require('express');
const path = require('path');
const session = require('express-session');
const bodyParser = require('body-parser');
const cors = require('cors');
require('dotenv').config();

// Initialize Express app
const app = express();

// Middleware Configuration
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session Configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'resume-builder-secret',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// View Engine Setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Resume Data Storage (In-memory for development, replace with DB in production)
const resumeStore = new Map();

// ==================== Routes ====================

// Home Page
app.get('/', (req, res) => {
  res.render('index', { title: 'Resume Builder' });
});

// Create/Edit Resume Page
app.get('/resume/:id?', (req, res) => {
  const resumeId = req.params.id || generateResumeId();
  const resume = resumeStore.get(resumeId) || getDefaultResume();
  res.render('resume-editor', { resumeId, resume });
});

// API: Get Resume
app.get('/api/resume/:id', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (resume) {
    res.json({ success: true, data: resume });
  } else {
    res.status(404).json({ success: false, message: 'Resume not found' });
  }
});

// API: Save Resume
app.post('/api/resume/:id', (req, res) => {
  const resumeId = req.params.id;
  const resumeData = req.body;

  // Validation
  if (!resumeData.fullName || !resumeData.email) {
    return res.status(400).json({
      success: false,
      message: 'Full Name and Email are required'
    });
  }

  // Save resume
  resumeStore.set(resumeId, {
    ...resumeData,
    updatedAt: new Date(),
    id: resumeId
  });

  res.json({
    success: true,
    message: 'Resume saved successfully',
    resumeId: resumeId
  });
});

// API: Delete Resume
app.delete('/api/resume/:id', (req, res) => {
  const deleted = resumeStore.delete(req.params.id);
  if (deleted) {
    res.json({ success: true, message: 'Resume deleted successfully' });
  } else {
    res.status(404).json({ success: false, message: 'Resume not found' });
  }
});

// API: Export Resume as PDF
app.post('/api/resume/:id/export/pdf', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }

  // TODO: Implement PDF generation using libraries like pdfkit or puppeteer
  res.json({
    success: true,
    message: 'PDF export initiated',
    url: `/downloads/${req.params.id}.pdf`
  });
});

// API: Export Resume as JSON
app.post('/api/resume/:id/export/json', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }

  res.json({
    success: true,
    message: 'JSON export successful',
    data: resume
  });
});

// API: Import Resume from JSON
app.post('/api/resume/import', (req, res) => {
  const resumeId = generateResumeId();
  const resumeData = req.body;

  if (!resumeData.fullName || !resumeData.email) {
    return res.status(400).json({
      success: false,
      message: 'Invalid resume format'
    });
  }

  resumeStore.set(resumeId, {
    ...resumeData,
    createdAt: new Date(),
    id: resumeId
  });

  res.json({
    success: true,
    message: 'Resume imported successfully',
    resumeId: resumeId
  });
});

// API: Get all resumes (for dashboard)
app.get('/api/resumes', (req, res) => {
  const resumes = Array.from(resumeStore.values()).map(resume => ({
    id: resume.id,
    fullName: resume.fullName,
    email: resume.email,
    createdAt: resume.createdAt,
    updatedAt: resume.updatedAt
  }));

  res.json({
    success: true,
    data: resumes
  });
});

// API: Add Experience
app.post('/api/resume/:id/experience', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }

  const experience = {
    id: generateId(),
    company: req.body.company,
    position: req.body.position,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    description: req.body.description,
    isCurrentlyWorking: req.body.isCurrentlyWorking || false
  };

  if (!resume.experience) {
    resume.experience = [];
  }

  resume.experience.push(experience);
  resumeStore.set(req.params.id, resume);

  res.json({
    success: true,
    message: 'Experience added successfully',
    experience: experience
  });
});

// API: Add Education
app.post('/api/resume/:id/education', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }

  const education = {
    id: generateId(),
    school: req.body.school,
    degree: req.body.degree,
    field: req.body.field,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    grade: req.body.grade
  };

  if (!resume.education) {
    resume.education = [];
  }

  resume.education.push(education);
  resumeStore.set(req.params.id, resume);

  res.json({
    success: true,
    message: 'Education added successfully',
    education: education
  });
});

// API: Add Skills
app.post('/api/resume/:id/skills', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }

  const skill = {
    id: generateId(),
    category: req.body.category,
    skills: req.body.skills // Array of skill strings
  };

  if (!resume.skills) {
    resume.skills = [];
  }

  resume.skills.push(skill);
  resumeStore.set(req.params.id, resume);

  res.json({
    success: true,
    message: 'Skills added successfully',
    skill: skill
  });
});

// API: Add Projects
app.post('/api/resume/:id/projects', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }

  const project = {
    id: generateId(),
    title: req.body.title,
    description: req.body.description,
    technologies: req.body.technologies,
    link: req.body.link
  };

  if (!resume.projects) {
    resume.projects = [];
  }

  resume.projects.push(project);
  resumeStore.set(req.params.id, resume);

  res.json({
    success: true,
    message: 'Project added successfully',
    project: project
  });
});

// API: Delete section item
app.delete('/api/resume/:id/:section/:itemId', (req, res) => {
  const resume = resumeStore.get(req.params.id);
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }

  const section = req.params.section;
  if (resume[section] && Array.isArray(resume[section])) {
    resume[section] = resume[section].filter(item => item.id !== req.params.itemId);
    resumeStore.set(req.params.id, resume);
    res.json({ success: true, message: 'Item deleted successfully' });
  } else {
    res.status(404).json({ success: false, message: 'Section not found' });
  }
});

// ==================== Error Handling ====================

app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

app.use((req, res) => {
  res.status(404).render('404', { title: 'Page Not Found' });
});

// ==================== Helper Functions ====================

/**
 * Generate a unique resume ID
 */
function generateResumeId() {
  return 'resume_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Generate a unique item ID
 */
function generateId() {
  return 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Get default resume structure
 */
function getDefaultResume() {
  return {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    summary: '',
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

// ==================== Server Initialization ====================

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

const server = app.listen(PORT, HOST, () => {
  console.log(`
  ╔═══════════════════════════════════════════════════╗
  ║         Resume Builder Application                ║
  ║              Server is running                    ║
  ╠═══════════════════════════════════════════════════╣
  ║  Host:  ${HOST.padEnd(42)}║
  ║  Port:  ${PORT.toString().padEnd(42)}║
  ║  URL:   http://${HOST}:${PORT}${' '.padEnd(30)}║
  ╚═══════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

module.exports = app;
