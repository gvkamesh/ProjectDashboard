const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'portfolio.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create projects table
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_code TEXT UNIQUE NOT NULL,
    project_name TEXT NOT NULL,
    project_type TEXT NOT NULL CHECK(project_type IN ('Run', 'Grow', 'Transform')),
    senior_director TEXT,
    director TEXT,
    tech_manager TEXT,
    scrum_master TEXT,
    product_manager TEXT,
    aligned_mwow INTEGER DEFAULT 0,
    budget REAL NOT NULL DEFAULT 0,
    business_area TEXT,
    business_domain TEXT,
    total_members INTEGER DEFAULT 0,
    sre_members INTEGER DEFAULT 0,
    onsite_contractors INTEGER DEFAULT 0,
    offshore_contractors INTEGER DEFAULT 0,
    vendor_company TEXT,
    funding_type TEXT CHECK(funding_type IN ('CapEx', 'OpEx')),
    key_objective TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )
`);

// Create indexes for frequently filtered columns
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_projects_type ON projects(project_type);
  CREATE INDEX IF NOT EXISTS idx_projects_area ON projects(business_area);
  CREATE INDEX IF NOT EXISTS idx_projects_domain ON projects(business_domain);
  CREATE INDEX IF NOT EXISTS idx_projects_director ON projects(senior_director);
`);

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'viewer' CHECK(role IN ('viewer', 'editor', 'admin')),
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

// Seed a default admin user if none exists
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (userCount.count === 0) {
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('admin', hash, 'admin');
}

// Seed sample projects if none exist
const projectCount = db.prepare('SELECT COUNT(*) as count FROM projects').get();
if (projectCount.count === 0) {
  const sampleProjects = [
    {
      project_code: 'PRJ-001', project_name: 'Supply Chain Optimization Platform', project_type: 'Transform',
      senior_director: 'Priya Balaji', director: 'Anand Sharma', tech_manager: 'Ravi Kumar',
      scrum_master: 'Deepa Nair', product_manager: 'Vikram Singh', aligned_mwow: 1,
      budget: 2500000, business_area: 'Supply Chain', business_domain: 'SCOperations',
      total_members: 18, sre_members: 3, onsite_contractors: 4, offshore_contractors: 8,
      vendor_company: 'TCS', funding_type: 'CapEx',
      key_objective: 'Modernize the supply chain platform with real-time tracking, AI-driven demand forecasting, and automated inventory management to reduce operational costs by 25%.'
    },
    {
      project_code: 'PRJ-002', project_name: 'Pricing Engine Revamp', project_type: 'Grow',
      senior_director: 'Satish Kulkarni', director: 'Meena Patel', tech_manager: 'Suresh Reddy',
      scrum_master: 'Anjali Desai', product_manager: 'Kiran Rao', aligned_mwow: 1,
      budget: 1800000, business_area: 'Merchandising & Pricing', business_domain: 'Pricing',
      total_members: 12, sre_members: 2, onsite_contractors: 3, offshore_contractors: 5,
      vendor_company: 'Infosys', funding_type: 'CapEx',
      key_objective: 'Build a dynamic pricing engine with competitive analysis integration and ML-based price optimization to improve margins by 15%.'
    },
    {
      project_code: 'PRJ-003', project_name: 'Inventory Management System', project_type: 'Run',
      senior_director: 'Ruth Minj', director: 'Prakash Joshi', tech_manager: 'Amit Verma',
      scrum_master: 'Sunita Gupta', product_manager: 'Rahul Mehta', aligned_mwow: 0,
      budget: 950000, business_area: 'Supply Chain', business_domain: 'Inventory',
      total_members: 8, sre_members: 1, onsite_contractors: 2, offshore_contractors: 3,
      vendor_company: 'Wipro', funding_type: 'OpEx',
      key_objective: 'Maintain and enhance the existing inventory management system with bug fixes, performance improvements, and minor feature additions.'
    },
    {
      project_code: 'PRJ-004', project_name: 'Delivery Tracking Dashboard', project_type: 'Grow',
      senior_director: 'Priya Balaji', director: 'Anand Sharma', tech_manager: 'Neha Kapoor',
      scrum_master: 'Arjun Menon', product_manager: 'Pooja Iyer', aligned_mwow: 1,
      budget: 1200000, business_area: 'Supply Chain', business_domain: 'Delivery',
      total_members: 10, sre_members: 2, onsite_contractors: 2, offshore_contractors: 4,
      vendor_company: 'Cognizant', funding_type: 'CapEx',
      key_objective: 'Create a real-time delivery tracking dashboard with route optimization and customer notification systems.'
    },
    {
      project_code: 'PRJ-005', project_name: 'Hazmat Compliance Portal', project_type: 'Run',
      senior_director: 'Satish Kulkarni', director: 'Meena Patel', tech_manager: 'Rajesh Pillai',
      scrum_master: 'Kavitha Nair', product_manager: 'Manoj Kumar', aligned_mwow: 0,
      budget: 650000, business_area: 'Supply Chain', business_domain: 'Hazmat',
      total_members: 6, sre_members: 1, onsite_contractors: 1, offshore_contractors: 2,
      vendor_company: 'HCL', funding_type: 'OpEx',
      key_objective: 'Maintain regulatory compliance portal for hazardous materials management with updated safety protocols and reporting capabilities.'
    },
    {
      project_code: 'PRJ-006', project_name: 'Merchandising Analytics Platform', project_type: 'Transform',
      senior_director: 'Ruth Minj', director: 'Prakash Joshi', tech_manager: 'Divya Sharma',
      scrum_master: 'Sanjay Mishra', product_manager: 'Priyanka Das', aligned_mwow: 1,
      budget: 3200000, business_area: 'Merchandising & Pricing', business_domain: 'Merch & Assortment Planning',
      total_members: 22, sre_members: 4, onsite_contractors: 5, offshore_contractors: 10,
      vendor_company: 'Accenture', funding_type: 'CapEx',
      key_objective: 'Build an AI-powered merchandising analytics platform with assortment planning, demand sensing, and automated replenishment capabilities.'
    },
    {
      project_code: 'PRJ-007', project_name: 'Transportation Route Optimizer', project_type: 'Grow',
      senior_director: 'Priya Balaji', director: 'Anand Sharma', tech_manager: 'Ravi Kumar',
      scrum_master: 'Deepa Nair', product_manager: 'Vikram Singh', aligned_mwow: 1,
      budget: 1500000, business_area: 'Supply Chain', business_domain: 'Transportation',
      total_members: 14, sre_members: 2, onsite_contractors: 3, offshore_contractors: 6,
      vendor_company: 'TCS', funding_type: 'CapEx',
      key_objective: 'Develop intelligent route optimization system with real-time traffic integration that reduces transportation costs by 20%.'
    },
    {
      project_code: 'PRJ-008', project_name: 'Private Brands Analytics', project_type: 'Run',
      senior_director: 'Satish Kulkarni', director: 'Meena Patel', tech_manager: 'Suresh Reddy',
      scrum_master: 'Anjali Desai', product_manager: 'Kiran Rao', aligned_mwow: 0,
      budget: 780000, business_area: 'Merchandising & Pricing', business_domain: 'Private Brands & ESG',
      total_members: 7, sre_members: 1, onsite_contractors: 2, offshore_contractors: 3,
      vendor_company: 'Infosys', funding_type: 'OpEx',
      key_objective: 'Maintain and enhance private brands performance analytics with ESG compliance tracking and sustainability metrics.'
    },
    {
      project_code: 'PRJ-009', project_name: 'Reverse Logistics Platform', project_type: 'Transform',
      senior_director: 'Ruth Minj', director: 'Prakash Joshi', tech_manager: 'Amit Verma',
      scrum_master: 'Sunita Gupta', product_manager: 'Rahul Mehta', aligned_mwow: 1,
      budget: 2100000, business_area: 'Supply Chain', business_domain: 'Reverse Logistics',
      total_members: 16, sre_members: 3, onsite_contractors: 4, offshore_contractors: 7,
      vendor_company: 'Wipro', funding_type: 'CapEx',
      key_objective: 'Build end-to-end reverse logistics platform with automated returns processing, quality inspection workflows, and refurbishment tracking.'
    },
    {
      project_code: 'PRJ-010', project_name: 'EPC Modernization', project_type: 'Grow',
      senior_director: 'Priya Balaji', director: 'Anand Sharma', tech_manager: 'Neha Kapoor',
      scrum_master: 'Arjun Menon', product_manager: 'Pooja Iyer', aligned_mwow: 1,
      budget: 1650000, business_area: 'Merchandising & Pricing', business_domain: 'Merch & EPC',
      total_members: 11, sre_members: 2, onsite_contractors: 3, offshore_contractors: 5,
      vendor_company: 'Cognizant', funding_type: 'CapEx',
      key_objective: 'Modernize the EPC (Electronic Product Code) system with RFID integration and real-time product tracking across the merchandising supply chain.'
    },
    {
      project_code: 'PRJ-011', project_name: 'Logistics Operations Dashboard', project_type: 'Run',
      senior_director: 'Satish Kulkarni', director: 'Meena Patel', tech_manager: 'Rajesh Pillai',
      scrum_master: 'Kavitha Nair', product_manager: 'Manoj Kumar', aligned_mwow: 0,
      budget: 520000, business_area: 'Supply Chain', business_domain: 'Logistics Operations & EPT',
      total_members: 5, sre_members: 1, onsite_contractors: 1, offshore_contractors: 2,
      vendor_company: 'HCL', funding_type: 'OpEx',
      key_objective: 'Maintain operational dashboards for logistics performance monitoring with EPT tracking and warehouse efficiency metrics.'
    },
    {
      project_code: 'PRJ-012', project_name: 'Dynamic Pricing AI Engine', project_type: 'Transform',
      senior_director: 'Ruth Minj', director: 'Prakash Joshi', tech_manager: 'Divya Sharma',
      scrum_master: 'Sanjay Mishra', product_manager: 'Priyanka Das', aligned_mwow: 1,
      budget: 2800000, business_area: 'Merchandising & Pricing', business_domain: 'Pricing',
      total_members: 20, sre_members: 3, onsite_contractors: 5, offshore_contractors: 9,
      vendor_company: 'Accenture', funding_type: 'CapEx',
      key_objective: 'Develop an AI-driven dynamic pricing engine with competitor price monitoring, elasticity modeling, and automated markdown optimization.'
    }
  ];

  const insert = db.prepare(`
    INSERT INTO projects (project_code, project_name, project_type, senior_director, director,
      tech_manager, scrum_master, product_manager, aligned_mwow, budget, business_area,
      business_domain, total_members, sre_members, onsite_contractors, offshore_contractors,
      vendor_company, funding_type, key_objective)
    VALUES (@project_code, @project_name, @project_type, @senior_director, @director,
      @tech_manager, @scrum_master, @product_manager, @aligned_mwow, @budget, @business_area,
      @business_domain, @total_members, @sre_members, @onsite_contractors, @offshore_contractors,
      @vendor_company, @funding_type, @key_objective)
  `);

  const insertMany = db.transaction((projects) => {
    for (const p of projects) insert.run(p);
  });

  insertMany(sampleProjects);
}

module.exports = db;
