import express from 'express';
import cors from 'cors';
import multer from 'multer';
import XLSX from 'xlsx';
import { initDatabase, query, queryOne, run, transaction } from './db.js';
import { exportSalaryExcel } from './excel-export.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const upload = multer({ dest: path.join(__dirname, 'uploads') });

app.use(cors());
app.use(express.json());

// Wait for database initialization
let dbReady = false;
let initPromise = null;

export async function initApp(dbPath) {
  if (initPromise) return initPromise;

  initPromise = initDatabase(dbPath).then(() => {
    dbReady = true;
    console.log('Database initialized at:', dbPath);
  }).catch(err => {
    console.error('Database initialization failed:', err);
    throw err;
  });

  return initPromise;
}

// Middleware to check if DB is ready
app.use((req, res, next) => {
  if (!dbReady) {
    return res.status(503).json({ error: 'Database is initializing' });
  }
  next();
});

// ========== Shops API ==========
app.get('/api/shops', (req, res) => {
  const shops = query('SELECT * FROM shops ORDER BY name');
  res.json(shops);
});

app.post('/api/shops', (req, res) => {
  const { name } = req.body;
  try {
    const result = run('INSERT INTO shops (name) VALUES (?)', [name]);
    res.json({ id: result.lastInsertRowid, name });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      res.status(400).json({ error: '门店名称已存在' });
    } else {
      res.status(500).json({ error: e.message });
    }
  }
});

app.delete('/api/shops/:id', (req, res) => {
  run('DELETE FROM shops WHERE id = ?', [parseInt(req.params.id)]);
  res.json({ success: true });
});

// ========== Positions API ==========
app.get('/api/positions', (req, res) => {
  const positions = query('SELECT * FROM positions ORDER BY id');
  res.json(positions);
});

app.post('/api/positions', (req, res) => {
  const { name } = req.body;
  try {
    const result = run('INSERT INTO positions (name) VALUES (?)', [name]);
    res.json({ id: result.lastInsertRowid, name });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      res.status(400).json({ error: '岗位名称已存在' });
    } else {
      res.status(500).json({ error: e.message });
    }
  }
});

// ========== Employee Profiles API ==========
app.get('/api/employees', (req, res) => {
  const { shop_id, status } = req.query;
  let sql = `
    SELECT e.*, s.name as shop_name, p.name as position_name
    FROM employee_profiles e
    LEFT JOIN shops s ON e.shop_id = s.id
    LEFT JOIN positions p ON e.position_id = p.id
    WHERE 1=1
  `;
  const params = [];

  if (shop_id) {
    sql += ' AND e.shop_id = ?';
    params.push(parseInt(shop_id));
  }
  if (status !== undefined) {
    sql += ' AND e.status = ?';
    params.push(parseInt(status));
  }

  sql += ' ORDER BY e.shop_id, e.position_id, e.name';
  const employees = query(sql, params);
  res.json(employees);
});

app.get('/api/employees/:id', (req, res) => {
  const employee = queryOne(`
    SELECT e.*, s.name as shop_name, p.name as position_name
    FROM employee_profiles e
    LEFT JOIN shops s ON e.shop_id = s.id
    LEFT JOIN positions p ON e.position_id = p.id
    WHERE e.id = ?
  `, [parseInt(req.params.id)]);
  res.json(employee);
});

app.post('/api/employees', (req, res) => {
  const { name, shop_id, position_id, std_base, social_security_subsidy, comp_subsidy, post_subsidy } = req.body;
  try {
    const result = run(`
      INSERT INTO employee_profiles (name, shop_id, position_id, std_base, social_security_subsidy, comp_subsidy, post_subsidy)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [name, shop_id, position_id, std_base || 0, social_security_subsidy || 0, comp_subsidy || 0, post_subsidy || 0]);
    res.json({ id: result.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/employees/:id', (req, res) => {
  const { name, shop_id, position_id, std_base, social_security_subsidy, comp_subsidy, post_subsidy, status } = req.body;
  try {
    run(`
      UPDATE employee_profiles
      SET name = ?, shop_id = ?, position_id = ?, std_base = ?, social_security_subsidy = ?, comp_subsidy = ?, post_subsidy = ?, status = ?, updated_at = datetime('now')
      WHERE id = ?
    `, [name, shop_id, position_id, std_base, social_security_subsidy, comp_subsidy, post_subsidy, status, parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/employees/:id', (req, res) => {
  run('DELETE FROM employee_profiles WHERE id = ?', [parseInt(req.params.id)]);
  res.json({ success: true });
});

// ========== Monthly Salary Records API ==========
app.get('/api/salary/:year/:month', (req, res) => {
  const { year, month } = req.params;
  const records = query(`
    SELECT msr.*, e.name as employee_name, e.shop_id, s.name as shop_name,
           e.std_base, e.social_security_subsidy, e.comp_subsidy, e.post_subsidy
    FROM monthly_salary_records msr
    JOIN employee_profiles e ON msr.employee_id = e.id
    LEFT JOIN shops s ON e.shop_id = s.id
    WHERE msr.year = ? AND msr.month = ?
    ORDER BY e.shop_id, e.position_id, e.name
  `, [parseInt(year), parseInt(month)]);
  res.json(records);
});

app.post('/api/salary/:year/:month', (req, res) => {
  const { year, month } = req.params;
  const { records } = req.body;

  try {
    transaction(() => {
      for (const r of records) {
        const existing = queryOne(
          'SELECT id FROM monthly_salary_records WHERE employee_id = ? AND year = ? AND month = ?',
          [r.employee_id, parseInt(year), parseInt(month)]
        );

        if (existing) {
          run(`
            UPDATE monthly_salary_records
            SET position_name = ?, actual_attendance = ?, public_holidays = ?, leave_days = ?,
                full_attendance_bonus = ?, performance_review = ?, task_bonus = ?,
                public_holiday_subsidy = ?, late_missed_clockin = ?, commission = ?,
                no_complaint_bonus = ?, no_error_bonus = ?, position_subsidy = ?, other_bonus = ?,
                calculated_net_salary = ?, updated_at = datetime('now')
            WHERE employee_id = ? AND year = ? AND month = ?
          `, [
            r.position_name, r.actual_attendance || 0, r.public_holidays || 0, r.leave_days || 0,
            r.full_attendance_bonus || 0, r.performance_review || 0, r.task_bonus || 0,
            r.public_holiday_subsidy || 0, r.late_missed_clockin || 0, r.commission || 0,
            r.no_complaint_bonus || 0, r.no_error_bonus || 0, r.position_subsidy || 0, r.other_bonus || 0,
            r.calculated_net_salary || 0,
            r.employee_id, parseInt(year), parseInt(month)
          ]);
        } else {
          run(`
            INSERT INTO monthly_salary_records
              (employee_id, year, month, position_name, actual_attendance, public_holidays, leave_days,
               full_attendance_bonus, performance_review, task_bonus, public_holiday_subsidy,
               late_missed_clockin, commission, no_complaint_bonus, no_error_bonus, position_subsidy, other_bonus,
               calculated_net_salary)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            r.employee_id, parseInt(year), parseInt(month), r.position_name,
            r.actual_attendance || 0, r.public_holidays || 0, r.leave_days || 0,
            r.full_attendance_bonus || 0, r.performance_review || 0, r.task_bonus || 0,
            r.public_holiday_subsidy || 0, r.late_missed_clockin || 0, r.commission || 0,
            r.no_complaint_bonus || 0, r.no_error_bonus || 0, r.position_subsidy || 0, r.other_bonus || 0,
            r.calculated_net_salary || 0
          ]);
        }
      }
    });
    res.json({ success: true, count: records.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Initialize month from previous month or employee profiles
app.post('/api/salary/:year/:month/init', (req, res) => {
  const { year, month } = req.params;
  const { source } = req.body;

  const workDays = queryOne("SELECT value FROM system_settings WHERE key = 'work_days_per_month'");
  const workDaysPerMonth = workDays ? parseInt(workDays.value) : 26;

  let employees;

  if (source === 'previous') {
    let prevYear = parseInt(year);
    let prevMonth = parseInt(month) - 1;
    if (prevMonth === 0) {
      prevMonth = 12;
      prevYear--;
    }

    const prevRecords = query(
      'SELECT * FROM monthly_salary_records WHERE year = ? AND month = ?',
      [prevYear, prevMonth]
    );

    if (prevRecords.length > 0) {
      transaction(() => {
        for (const r of prevRecords) {
          const existing = queryOne(
            'SELECT id FROM monthly_salary_records WHERE employee_id = ? AND year = ? AND month = ?',
            [r.employee_id, parseInt(year), parseInt(month)]
          );

          if (!existing) {
            run(`
              INSERT INTO monthly_salary_records
                (employee_id, year, month, position_name, actual_attendance, public_holidays, leave_days,
                 full_attendance_bonus, performance_review, task_bonus, public_holiday_subsidy,
                 late_missed_clockin, commission, calculated_net_salary)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
            `, [
              r.employee_id, parseInt(year), parseInt(month), r.position_name,
              0, 0, 0, 0, 0, 0, 0, 0, 0
            ]);
          }
        }
      });
      return res.json({ success: true, source: 'previous', count: prevRecords.length });
    }
  }

  employees = query(`
    SELECT e.*, p.name as position_name
    FROM employee_profiles e
    LEFT JOIN positions p ON e.position_id = p.id
    WHERE e.status = 1
  `);

  transaction(() => {
    for (const e of employees) {
      const existing = queryOne(
        'SELECT id FROM monthly_salary_records WHERE employee_id = ? AND year = ? AND month = ?',
        [e.id, parseInt(year), parseInt(month)]
      );

      if (!existing) {
        // Calculate initial net salary
        const totalBase = (e.std_base || 0) + (e.social_security_subsidy || 0) + (e.comp_subsidy || 0);
        const calculatedNetSalary = totalBase + (e.post_subsidy || 0);

        run(`
          INSERT INTO monthly_salary_records
            (employee_id, year, month, position_name, actual_attendance, public_holidays, leave_days,
             full_attendance_bonus, performance_review, task_bonus, public_holiday_subsidy,
             late_missed_clockin, commission, no_complaint_bonus, no_error_bonus, position_subsidy, other_bonus,
             calculated_net_salary)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          e.id, parseInt(year), parseInt(month), e.position_name,
          workDaysPerMonth, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          calculatedNetSalary
        ]);
      }
    }
  });

  res.json({ success: true, source: 'profiles', count: employees.length });
});

// ========== Excel Export ==========
app.get('/api/export/:year/:month', async (req, res) => {
  try {
    await exportSalaryExcel(req.params.year, req.params.month, res);
  } catch (e) {
    console.error('Export error:', e);
    res.status(500).json({ error: e.message });
  }
});

// ========== Import from Excel ==========
app.post('/api/import/employees', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '请上传文件' });
  }

  try {
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    // Get raw data as array of arrays
    const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    let imported = 0;
    let currentShop = '';
    let currentPosition = '';

    transaction(() => {
      for (let i = 0; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || row.length === 0) continue;

        const cellA = row[0] ? String(row[0]).trim() : '';
        const cellB = row[1] ? String(row[1]).trim() : '';

        // Check if this is a header row (contains '基础' or '出勤')
        const isHeader = row.some(cell =>
          cell && String(cell).includes('基础')
        ) || (cellB === '出勤');

        if (isHeader) {
          // If cellA has value, it's the position name
          if (cellA && !['岗位', '姓名', '基础'].some(k => cellA.includes(k))) {
            currentPosition = cellA;
          }
          continue;
        }

        // Check if this is a title row (contains '工资' or '月份')
        if (cellA && (cellA.includes('工资') || cellA.includes('月份'))) {
          continue;
        }

        // Check if this is a shop name row (single cell in first column, no numbers)
        if (cellA && !cellB && !row[1] && !row[2] && isNaN(cellA)) {
          // Could be shop name if it doesn't look like a person name
          if (cellA.length > 1 && !currentShop) {
            currentShop = cellA;
          }
          continue;
        }

        // Check if this is a data row (cellA is name, cellB is number)
        if (cellA && cellB && !isNaN(cellB)) {
          const name = cellA;
          const shopName = currentShop || '默认门店';
          const posName = currentPosition || '营业员'; // Default to 营业员 if empty

          // Extract salary values
          const std_base = parseFloat(row[2]) || 0;      // C列：基础
          const social = parseFloat(row[3]) || 0;         // D列：社保补贴
          const comp = parseFloat(row[4]) || 0;           // E列：综合补贴
          const post = parseFloat(row[5]) || 0;           // F列：岗位补助

          // Insert shop if not exists
          let shop = queryOne('SELECT id FROM shops WHERE name = ?', [shopName]);
          if (!shop) {
            run('INSERT INTO shops (name) VALUES (?)', [shopName]);
            shop = queryOne('SELECT id FROM shops WHERE name = ?', [shopName]);
          }

          // Insert position if not exists
          let pos = queryOne('SELECT id FROM positions WHERE name = ?', [posName]);
          if (!pos) {
            run('INSERT INTO positions (name) VALUES (?)', [posName]);
            pos = queryOne('SELECT id FROM positions WHERE name = ?', [posName]);
          }

          // Check if employee already exists
          const existing = queryOne('SELECT id FROM employee_profiles WHERE name = ? AND shop_id = ?', [name, shop.id]);

          if (!existing) {
            run(`
              INSERT INTO employee_profiles (name, shop_id, position_id, std_base, social_security_subsidy, comp_subsidy, post_subsidy)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [name, shop.id, pos.id, std_base, social, comp, post]);
            imported++;
          }
        }
      }
    });

    res.json({ success: true, imported });
  } catch (e) {
    console.error('Import error:', e);
    res.status(500).json({ error: e.message });
  }
});

// ========== System Settings ==========
app.get('/api/settings', (req, res) => {
  const settings = query('SELECT * FROM system_settings');
  res.json(Object.fromEntries(settings.map(s => [s.key, s.value])));
});

app.put('/api/settings', (req, res) => {
  try {
    transaction(() => {
      for (const [key, value] of Object.entries(req.body)) {
        const existing = queryOne('SELECT key FROM system_settings WHERE key = ?', [key]);
        if (existing) {
          run('UPDATE system_settings SET value = ? WHERE key = ?', [String(value), key]);
        } else {
          run('INSERT INTO system_settings (key, value) VALUES (?, ?)', [key, String(value)]);
        }
      }
    });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ========== Dashboard Stats ==========
app.get('/api/dashboard/:year/:month', (req, res) => {
  const { year, month } = req.params;

  const totalEmployees = queryOne('SELECT COUNT(*) as count FROM employee_profiles WHERE status = 1');
  const monthRecords = queryOne(
    'SELECT COUNT(*) as count, SUM(calculated_net_salary) as total FROM monthly_salary_records WHERE year = ? AND month = ?',
    [parseInt(year), parseInt(month)]
  );

  const byShop = query(`
    SELECT s.name as shop_name, COUNT(*) as count, SUM(msr.calculated_net_salary) as total
    FROM monthly_salary_records msr
    JOIN employee_profiles e ON msr.employee_id = e.id
    LEFT JOIN shops s ON e.shop_id = s.id
    WHERE msr.year = ? AND msr.month = ?
    GROUP BY s.id
    ORDER BY s.name
  `, [parseInt(year), parseInt(month)]);

  res.json({
    totalEmployees: totalEmployees?.count || 0,
    monthRecords: monthRecords?.count || 0,
    monthTotal: monthRecords?.total || 0,
    byShop
  });
});

export { app };
export default app;
