const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/projects/stats/kpis — KPI summary
router.get('/stats/kpis', (req, res) => {
  try {
    const { business_area, business_domain, project_type, senior_director } = req.query;

    let where = [];
    let params = {};
    if (business_area) { where.push('business_area = @business_area'); params.business_area = business_area; }
    if (business_domain) { where.push('business_domain = @business_domain'); params.business_domain = business_domain; }
    if (project_type) { where.push('project_type = @project_type'); params.project_type = project_type; }
    if (senior_director) { where.push('senior_director = @senior_director'); params.senior_director = senior_director; }

    const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';

    const kpis = db.prepare(`
      SELECT
        COUNT(*) as total_projects,
        COALESCE(SUM(budget), 0) as total_budget,
        COALESCE(AVG(budget), 0) as avg_budget,
        COALESCE(SUM(total_members), 0) as total_members
      FROM projects ${whereClause}
    `).get(params);

    res.json(kpis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/stats/aggregation — Budget aggregations
router.get('/stats/aggregation', (req, res) => {
  try {
    const { business_area, business_domain, project_type, senior_director } = req.query;

    let where = [];
    let params = {};
    if (business_area) { where.push('business_area = @business_area'); params.business_area = business_area; }
    if (business_domain) { where.push('business_domain = @business_domain'); params.business_domain = business_domain; }
    if (project_type) { where.push('project_type = @project_type'); params.project_type = project_type; }
    if (senior_director) { where.push('senior_director = @senior_director'); params.senior_director = senior_director; }

    const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';

    const byType = db.prepare(`
      SELECT project_type as name, SUM(budget) as value, COUNT(*) as count
      FROM projects ${whereClause}
      GROUP BY project_type
    `).all(params);

    const byArea = db.prepare(`
      SELECT business_area as name, SUM(budget) as value, COUNT(*) as count
      FROM projects ${whereClause}
      GROUP BY business_area
    `).all(params);

    const byDomain = db.prepare(`
      SELECT business_domain as name, SUM(budget) as value, COUNT(*) as count
      FROM projects ${whereClause}
      GROUP BY business_domain
    `).all(params);

    const byDomainType = db.prepare(`
      SELECT business_domain as domain, project_type as type, SUM(budget) as value
      FROM projects ${whereClause}
      GROUP BY business_domain, project_type
    `).all(params);

    // Reshape for stacked bar chart
    const domainMap = {};
    byDomainType.forEach(row => {
      if (!domainMap[row.domain]) domainMap[row.domain] = { domain: row.domain };
      domainMap[row.domain][row.type] = row.value;
    });

    res.json({
      byType,
      byArea,
      byDomain,
      byDomainType: Object.values(domainMap)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects — List all projects (with search, filter, sort, pagination)
router.get('/', (req, res) => {
  try {
    const {
      search, business_area, business_domain, project_type, senior_director,
      sort_by = 'created_at', sort_order = 'DESC',
      page = 1, limit = 10
    } = req.query;

    let where = [];
    let params = {};

    if (search) {
      where.push("(project_code LIKE @search OR project_name LIKE @search OR tech_manager LIKE @search)");
      params.search = `%${search}%`;
    }
    if (business_area) { where.push('business_area = @business_area'); params.business_area = business_area; }
    if (business_domain) { where.push('business_domain = @business_domain'); params.business_domain = business_domain; }
    if (project_type) { where.push('project_type = @project_type'); params.project_type = project_type; }
    if (senior_director) { where.push('senior_director = @senior_director'); params.senior_director = senior_director; }

    const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';

    // Whitelist sortable columns
    const allowedSort = ['project_code', 'project_name', 'project_type', 'budget', 'business_area', 'business_domain', 'tech_manager', 'created_at'];
    const sortCol = allowedSort.includes(sort_by) ? sort_by : 'created_at';
    const sortDir = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

    const total = db.prepare(`SELECT COUNT(*) as count FROM projects ${whereClause}`).get(params).count;

    const projects = db.prepare(`
      SELECT * FROM projects ${whereClause}
      ORDER BY ${sortCol} ${sortDir}
      LIMIT ${parseInt(limit)} OFFSET ${offset}
    `).all(params);

    res.json({
      projects,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/:id — Get single project
router.get('/:id', (req, res) => {
  try {
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/projects — Create project
router.post('/', authenticateToken, (req, res) => {
  try {
    const {
      project_code, project_name, project_type, senior_director, director,
      tech_manager, scrum_master, product_manager, aligned_mwow,
      budget, business_area, business_domain, total_members, sre_members,
      onsite_contractors, offshore_contractors, vendor_company, funding_type, key_objective
    } = req.body;

    if (!project_code || !project_name || !project_type || budget === undefined) {
      return res.status(400).json({ error: 'Project Code, Project Name, Project Type, and Budget are required' });
    }

    const existing = db.prepare('SELECT id FROM projects WHERE project_code = ?').get(project_code);
    if (existing) {
      return res.status(409).json({ error: `Project Code "${project_code}" already exists` });
    }

    const result = db.prepare(`
      INSERT INTO projects (project_code, project_name, project_type, senior_director, director,
        tech_manager, scrum_master, product_manager, aligned_mwow, budget, business_area,
        business_domain, total_members, sre_members, onsite_contractors, offshore_contractors,
        vendor_company, funding_type, key_objective)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      project_code, project_name, project_type, senior_director || null, director || null,
      tech_manager || null, scrum_master || null, product_manager || null,
      aligned_mwow ? 1 : 0, parseFloat(budget), business_area || null,
      business_domain || null, parseInt(total_members) || 0, parseInt(sre_members) || 0,
      parseInt(onsite_contractors) || 0, parseInt(offshore_contractors) || 0,
      vendor_company || null, funding_type || null, key_objective || null
    );

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/projects/:id — Update project
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Project not found' });

    const {
      project_code, project_name, project_type, senior_director, director,
      tech_manager, scrum_master, product_manager, aligned_mwow,
      budget, business_area, business_domain, total_members, sre_members,
      onsite_contractors, offshore_contractors, vendor_company, funding_type, key_objective
    } = req.body;

    // Check unique constraint if project_code changed
    if (project_code && project_code !== existing.project_code) {
      const dup = db.prepare('SELECT id FROM projects WHERE project_code = ? AND id != ?').get(project_code, req.params.id);
      if (dup) {
        return res.status(409).json({ error: `Project Code "${project_code}" already exists` });
      }
    }

    db.prepare(`
      UPDATE projects SET
        project_code = ?, project_name = ?, project_type = ?, senior_director = ?, director = ?,
        tech_manager = ?, scrum_master = ?, product_manager = ?, aligned_mwow = ?,
        budget = ?, business_area = ?, business_domain = ?, total_members = ?, sre_members = ?,
        onsite_contractors = ?, offshore_contractors = ?, vendor_company = ?, funding_type = ?,
        key_objective = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      project_code || existing.project_code,
      project_name || existing.project_name,
      project_type || existing.project_type,
      senior_director !== undefined ? senior_director : existing.senior_director,
      director !== undefined ? director : existing.director,
      tech_manager !== undefined ? tech_manager : existing.tech_manager,
      scrum_master !== undefined ? scrum_master : existing.scrum_master,
      product_manager !== undefined ? product_manager : existing.product_manager,
      aligned_mwow !== undefined ? (aligned_mwow ? 1 : 0) : existing.aligned_mwow,
      budget !== undefined ? parseFloat(budget) : existing.budget,
      business_area !== undefined ? business_area : existing.business_area,
      business_domain !== undefined ? business_domain : existing.business_domain,
      total_members !== undefined ? parseInt(total_members) : existing.total_members,
      sre_members !== undefined ? parseInt(sre_members) : existing.sre_members,
      onsite_contractors !== undefined ? parseInt(onsite_contractors) : existing.onsite_contractors,
      offshore_contractors !== undefined ? parseInt(offshore_contractors) : existing.offshore_contractors,
      vendor_company !== undefined ? vendor_company : existing.vendor_company,
      funding_type !== undefined ? funding_type : existing.funding_type,
      key_objective !== undefined ? key_objective : existing.key_objective,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/projects/:id — Delete project
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
