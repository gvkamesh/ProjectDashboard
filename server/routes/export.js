const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const db = require('../db');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ─── GET /api/export/excel — Download projects as Excel ──────────────────────
router.get('/excel', (req, res) => {
  try {
    const { business_area, business_domain, project_type, senior_director } = req.query;

    let where = [];
    let params = {};
    if (business_area) { where.push('business_area = @business_area'); params.business_area = business_area; }
    if (business_domain) { where.push('business_domain = @business_domain'); params.business_domain = business_domain; }
    if (project_type) { where.push('project_type = @project_type'); params.project_type = project_type; }
    if (senior_director) { where.push('senior_director = @senior_director'); params.senior_director = senior_director; }

    const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';
    const projects = db.prepare(`SELECT * FROM projects ${whereClause} ORDER BY project_code`).all(params);

    // Format data for Excel with readable headers
    const rows = projects.map(p => ({
      'Project Code': p.project_code,
      'Project Name': p.project_name,
      'Project Type': p.project_type,
      'Senior Director': p.senior_director || '',
      'Director': p.director || '',
      'Tech Manager': p.tech_manager || '',
      'Scrum Master': p.scrum_master || '',
      'Product Manager': p.product_manager || '',
      'Aligned with Mwow': p.aligned_mwow ? 'Yes' : 'No',
      'Budget': p.budget,
      'Business Area': p.business_area || '',
      'Business Domain': p.business_domain || '',
      'Total Team Members': p.total_members || 0,
      'SRE Members': p.sre_members || 0,
      'Onsite Contractors': p.onsite_contractors || 0,
      'Offshore Contractors': p.offshore_contractors || 0,
      'Vendor Company': p.vendor_company || '',
      'Funding Type': p.funding_type || '',
      'Key Objective': p.key_objective || '',
      'Created At': p.created_at || '',
      'Updated At': p.updated_at || '',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);

    // Auto-size columns
    const colWidths = Object.keys(rows[0] || {}).map(key => ({
      wch: Math.max(key.length, ...rows.map(r => String(r[key] || '').length).slice(0, 50)) + 2
    }));
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, 'Projects');

    // ── Summary sheet ──
    const summaryByType = db.prepare(`
      SELECT project_type as "Project Type", COUNT(*) as "Count", SUM(budget) as "Total Budget", AVG(budget) as "Avg Budget"
      FROM projects ${whereClause} GROUP BY project_type
    `).all(params);

    const summaryByArea = db.prepare(`
      SELECT business_area as "Business Area", COUNT(*) as "Count", SUM(budget) as "Total Budget"
      FROM projects ${whereClause} GROUP BY business_area
    `).all(params);

    const wsSummary = XLSX.utils.aoa_to_sheet([
      ['Budget Summary by Project Type'],
      [],
    ]);
    XLSX.utils.sheet_add_json(wsSummary, summaryByType, { origin: 'A3' });

    const typeEndRow = 3 + summaryByType.length + 2;
    XLSX.utils.sheet_add_aoa(wsSummary, [['Budget Summary by Business Area']], { origin: `A${typeEndRow}` });
    XLSX.utils.sheet_add_json(wsSummary, summaryByArea, { origin: `A${typeEndRow + 2}` });

    wsSummary['!cols'] = [{ wch: 30 }, { wch: 10 }, { wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.header('Content-Disposition', 'attachment; filename="projects_report.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/export/import-excel — Import projects from Excel ──────────────
router.post('/import-excel', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Excel file is required' });
    }

    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = wb.SheetNames[0];
    if (!sheetName) {
      return res.status(400).json({ error: 'Excel file has no sheets' });
    }

    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Excel sheet has no data rows' });
    }

    // Map common header variations to DB column names
    const headerMap = {
      'project_code': 'project_code',
      'project code': 'project_code',
      'code': 'project_code',
      'project_name': 'project_name',
      'project name': 'project_name',
      'name': 'project_name',
      'project_type': 'project_type',
      'project type': 'project_type',
      'type': 'project_type',
      'senior_director': 'senior_director',
      'senior director': 'senior_director',
      'director': 'director',
      'tech_manager': 'tech_manager',
      'tech manager': 'tech_manager',
      'tech manager name': 'tech_manager',
      'tech_manager_name': 'tech_manager',
      'scrum_master': 'scrum_master',
      'scrum master': 'scrum_master',
      'scrum master name': 'scrum_master',
      'scrum_master_name': 'scrum_master',
      'product_manager': 'product_manager',
      'product manager': 'product_manager',
      'product manager name': 'product_manager',
      'product_manager_name': 'product_manager',
      'aligned_mwow': 'aligned_mwow',
      'aligned with mwow': 'aligned_mwow',
      'aligned_with_mwow': 'aligned_mwow',
      'budget': 'budget',
      'budget_allocated': 'budget',
      'budget allocated': 'budget',
      'business_area': 'business_area',
      'business area': 'business_area',
      'business_domain': 'business_domain',
      'business domain': 'business_domain',
      'total_members': 'total_members',
      'total members': 'total_members',
      'total team members': 'total_members',
      'total_team_members': 'total_members',
      'total number of team members': 'total_members',
      'total_number_of_team_members': 'total_members',
      'sre_members': 'sre_members',
      'sre members': 'sre_members',
      'sre members used': 'sre_members',
      'sre_members_used': 'sre_members',
      'onsite_contractors': 'onsite_contractors',
      'onsite contractors': 'onsite_contractors',
      'total onsite contractors': 'onsite_contractors',
      'total_onsite_contractors': 'onsite_contractors',
      'offshore_contractors': 'offshore_contractors',
      'offshore contractors': 'offshore_contractors',
      'total offshore contractors': 'offshore_contractors',
      'total_offshore_contractors': 'offshore_contractors',
      'vendor_company': 'vendor_company',
      'vendor company': 'vendor_company',
      'vendor company used': 'vendor_company',
      'vendor_company_used': 'vendor_company',
      'funding_type': 'funding_type',
      'funding type': 'funding_type',
      'funding project type': 'funding_type',
      'funding_project_type': 'funding_type',
      'key_objective': 'key_objective',
      'key objective': 'key_objective',
      'key objective of project': 'key_objective',
      'key_objective_of_project': 'key_objective',
    };

    // Detect header mapping from the first row's keys
    const excelHeaders = Object.keys(rows[0]);
    const columnMap = {};
    const mappedHeaders = [];
    const unmappedHeaders = [];

    excelHeaders.forEach(h => {
      const normalized = h.trim().toLowerCase();
      const dbCol = headerMap[normalized];
      if (dbCol) {
        columnMap[h] = dbCol;
        mappedHeaders.push({ excel: h, db: dbCol });
      } else {
        unmappedHeaders.push(h);
      }
    });

    const results = { created: 0, skipped: 0, errors: [], mappedHeaders, unmappedHeaders };

    const insertStmt = db.prepare(`
      INSERT INTO projects (project_code, project_name, project_type, senior_director, director,
        tech_manager, scrum_master, product_manager, aligned_mwow, budget, business_area,
        business_domain, total_members, sre_members, onsite_contractors, offshore_contractors,
        vendor_company, funding_type, key_objective)
      VALUES (@project_code, @project_name, @project_type, @senior_director, @director,
        @tech_manager, @scrum_master, @product_manager, @aligned_mwow, @budget, @business_area,
        @business_domain, @total_members, @sre_members, @onsite_contractors, @offshore_contractors,
        @vendor_company, @funding_type, @key_objective)
    `);

    const importAll = db.transaction(() => {
      rows.forEach((excelRow, idx) => {
        const rowNum = idx + 2; // Excel row (1-indexed header + 1)

        // Map Excel columns to DB columns
        const row = {};
        Object.entries(columnMap).forEach(([excelCol, dbCol]) => {
          row[dbCol] = String(excelRow[excelCol] ?? '').trim();
        });

        // Validate required fields
        if (!row.project_code) {
          results.errors.push(`Row ${rowNum}: Missing Project Code`);
          results.skipped++;
          return;
        }
        if (!row.project_name) {
          results.errors.push(`Row ${rowNum}: Missing Project Name`);
          results.skipped++;
          return;
        }
        if (!row.project_type || !['Run', 'Grow', 'Transform'].includes(row.project_type)) {
          results.errors.push(`Row ${rowNum}: Invalid Project Type "${row.project_type}" (must be Run, Grow, or Transform)`);
          results.skipped++;
          return;
        }

        // Check for duplicate project code
        const existing = db.prepare('SELECT id FROM projects WHERE project_code = ?').get(row.project_code);
        if (existing) {
          results.errors.push(`Row ${rowNum}: Project Code "${row.project_code}" already exists — skipped`);
          results.skipped++;
          return;
        }

        // Parse boolean and numeric values
        const mwow = row.aligned_mwow?.toLowerCase?.() || '';
        const project = {
          project_code: row.project_code,
          project_name: row.project_name,
          project_type: row.project_type,
          senior_director: row.senior_director || null,
          director: row.director || null,
          tech_manager: row.tech_manager || null,
          scrum_master: row.scrum_master || null,
          product_manager: row.product_manager || null,
          aligned_mwow: (mwow === 'yes' || mwow === '1' || mwow === 'true') ? 1 : 0,
          budget: parseFloat(row.budget) || 0,
          business_area: row.business_area || null,
          business_domain: row.business_domain || null,
          total_members: parseInt(row.total_members) || 0,
          sre_members: parseInt(row.sre_members) || 0,
          onsite_contractors: parseInt(row.onsite_contractors) || 0,
          offshore_contractors: parseInt(row.offshore_contractors) || 0,
          vendor_company: row.vendor_company || null,
          funding_type: row.funding_type || null,
          key_objective: row.key_objective || null,
        };

        try {
          insertStmt.run(project);
          results.created++;
        } catch (err) {
          results.errors.push(`Row ${rowNum}: ${err.message}`);
          results.skipped++;
        }
      });
    });

    importAll();

    res.json({
      message: `Import complete: ${results.created} created, ${results.skipped} skipped`,
      ...results
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/export/template — Download empty Excel template ────────────────
router.get('/template', (req, res) => {
  try {
    const headers = [
      'Project Code', 'Project Name', 'Project Type', 'Senior Director', 'Director',
      'Tech Manager', 'Scrum Master', 'Product Manager', 'Aligned with Mwow', 'Budget',
      'Business Area', 'Business Domain', 'Total Team Members', 'SRE Members',
      'Onsite Contractors', 'Offshore Contractors', 'Vendor Company', 'Funding Type',
      'Key Objective'
    ];

    const sampleRow = {
      'Project Code': 'PRJ-100',
      'Project Name': 'Sample Project',
      'Project Type': 'Grow',
      'Senior Director': 'Priya Balaji',
      'Director': 'John Doe',
      'Tech Manager': 'Jane Smith',
      'Scrum Master': 'Mike Ross',
      'Product Manager': 'Sarah Lee',
      'Aligned with Mwow': 'Yes',
      'Budget': 1500000,
      'Business Area': 'Supply Chain',
      'Business Domain': 'Delivery',
      'Total Team Members': 10,
      'SRE Members': 2,
      'Onsite Contractors': 3,
      'Offshore Contractors': 4,
      'Vendor Company': 'TCS',
      'Funding Type': 'CapEx',
      'Key Objective': 'Sample objective description'
    };

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([sampleRow], { header: headers });
    ws['!cols'] = headers.map(h => ({ wch: Math.max(h.length + 4, 18) }));
    XLSX.utils.book_append_sheet(wb, ws, 'Projects');

    // Add a reference sheet with valid dropdown values
    const refData = [];
    const maxLen = Math.max(3, 3, 11, 2); // max of all option arrays
    for (let i = 0; i < maxLen; i++) {
      refData.push({
        'Project Types': ['Run', 'Grow', 'Transform'][i] || '',
        'Senior Directors': ['Priya Balaji', 'Satish Kulkarni', 'Ruth Minj'][i] || '',
        'Business Areas': ['Supply Chain', 'Merchandising & Pricing'][i] || '',
        'Funding Types': ['CapEx', 'OpEx'][i] || '',
        'Business Domains': [
          'SCOperations', 'Delivery', 'Pricing', 'Transportation', 'Inventory',
          'Merch & Assortment Planning', 'Merch & EPC', 'Hazmat',
          'Private Brands & ESG', 'Reverse Logistics', 'Logistics Operations & EPT'
        ][i] || '',
      });
    }
    const wsRef = XLSX.utils.json_to_sheet(refData);
    wsRef['!cols'] = [{ wch: 16 }, { wch: 20 }, { wch: 25 }, { wch: 15 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, wsRef, 'Reference Values');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.header('Content-Disposition', 'attachment; filename="projects_template.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
