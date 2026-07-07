import ExcelJS from 'exceljs';
import { query, queryOne } from './db.js';

export async function exportSalaryExcel(year, month, res) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = '工资管理系统';

  // Get shop name from settings or use default
  const shopSetting = queryOne("SELECT value FROM system_settings WHERE key = 'shop_name'");
  const shopName = shopSetting?.value || '华联城';

  // Get work days setting
  const workDaysSetting = queryOne("SELECT value FROM system_settings WHERE key = 'work_days_per_month'");
  const workDaysPerMonth = workDaysSetting ? parseInt(workDaysSetting.value) : 26;

  // Get all records for this month grouped by shop
  const records = query(`
    SELECT msr.*, e.name as employee_name, e.shop_id, s.name as shop_name,
           e.std_base, e.social_security_subsidy, e.comp_subsidy, e.post_subsidy
    FROM monthly_salary_records msr
    JOIN employee_profiles e ON msr.employee_id = e.id
    LEFT JOIN shops s ON e.shop_id = s.id
    WHERE msr.year = ? AND msr.month = ?
    ORDER BY e.shop_id, e.position_id, e.name
  `, [parseInt(year), parseInt(month)]);

  // Group by shop
  const shopGroups = {};
  for (const r of records) {
    const shopNameKey = r.shop_name || '未分配门店';
    if (!shopGroups[shopNameKey]) {
      shopGroups[shopNameKey] = [];
    }
    shopGroups[shopNameKey].push(r);
  }

  const ws = workbook.addWorksheet('工资表');

  // Column definitions
  const columns = [
    { header: '岗位/姓名', key: 'name', width: 12 },
    { header: '出勤', key: 'attendance', width: 8 },
    { header: '基础', key: 'base', width: 10 },
    { header: '社保补贴', key: 'social', width: 10 },
    { header: '综合补贴', key: 'comp', width: 10 },
    { header: '岗位补助', key: 'post', width: 10 },
    { header: '请假', key: 'leave', width: 8 },
    { header: '全勤', key: 'full', width: 8 },
    { header: '提成', key: 'commission', width: 10 },
    { header: '绩效考核', key: 'performance', width: 10 },
    { header: '任务奖', key: 'task', width: 10 },
    { header: '公休补助', key: 'holiday', width: 10 },
    { header: '漏卡/迟到', key: 'late', width: 10 },
    { header: '实发工资', key: 'net', width: 12 }
  ];

  ws.columns = columns;

  // Style definitions
  const titleStyle = {
    font: { bold: true, size: 16 },
    alignment: { horizontal: 'center', vertical: 'middle' }
  };

  const shopHeaderStyle = {
    font: { bold: true, size: 14 },
    alignment: { horizontal: 'left', vertical: 'middle' }
  };

  const headerStyle = {
    font: { bold: true, size: 10 },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border: {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    },
    fill: {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD9E1F2' } // Light blue
    }
  };

  const dataStyle = {
    font: { size: 10 },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border: {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    }
  };

  const numberStyle = {
    font: { size: 10 },
    alignment: { horizontal: 'right', vertical: 'middle' },
    border: {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    },
    numFmt: '#,##0.00'
  };

  const positionStyle = {
    font: { bold: true, size: 10 },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border: {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    },
    fill: {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFF2CC' } // Light yellow
    }
  };

  const netSalaryStyle = {
    font: { bold: true, size: 11, color: { argb: 'FF0070C0' } },
    alignment: { horizontal: 'right', vertical: 'middle' },
    border: {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    },
    numFmt: '#,##0.00'
  };

  let currentRow = 1;

  // Process each shop group
  const shopNames = Object.keys(shopGroups);
  for (let shopIdx = 0; shopIdx < shopNames.length; shopIdx++) {
    const shopNameKey = shopNames[shopIdx];
    const employees = shopGroups[shopNameKey];

    // Title row - merged across all columns
    ws.mergeCells(currentRow, 1, currentRow, 14);
    const titleCell = ws.getCell(currentRow, 1);
    titleCell.value = `${shopName}${year}年${month}月份工资`;
    titleCell.style = titleStyle;
    ws.getRow(currentRow).height = 30;
    currentRow++;

    // Shop name row - merged across first 8 columns
    ws.mergeCells(currentRow, 1, currentRow, 8);
    const shopCell = ws.getCell(currentRow, 1);
    shopCell.value = shopNameKey;
    shopCell.style = shopHeaderStyle;
    ws.getRow(currentRow).height = 24;
    currentRow++;

    // Process each employee in this shop
    for (let empIdx = 0; empIdx < employees.length; empIdx++) {
      const emp = employees[empIdx];
      const isEven = empIdx % 2 === 0;
      const bgColor = isEven ? 'FFFFFFFF' : 'FFF2F2F2'; // White or light gray

      // Calculate values
      const stdBase = emp.std_base || 0;
      const socialSub = emp.social_security_subsidy || 0;
      const compSub = emp.comp_subsidy || 0;
      const postSub = emp.post_subsidy || 0;
      const actualAttendance = emp.actual_attendance || 0;
      const publicHolidays = emp.public_holidays || 0;
      const leaveDays = emp.leave_days || 0;

      // Calculate actual base salary
      const actualBase = (stdBase + socialSub + compSub) * (actualAttendance / workDaysPerMonth);

      // Row 1: Position + basic salary info
      const row1 = ws.getRow(currentRow);
      row1.values = [
        emp.position_name || '-',
        '-',
        actualBase,
        socialSub,
        compSub,
        postSub,
        leaveDays,
        emp.full_attendance_bonus || 0,
        '-',
        '-',
        '-',
        '-',
        emp.late_missed_clockin || 0,
        '-'
      ];

      // Apply position style to first cell
      row1.getCell(1).style = {
        ...positionStyle,
        fill: {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: bgColor }
        }
      };

      // Apply styles to other cells
      for (let col = 2; col <= 14; col++) {
        const cell = row1.getCell(col);
        if ([3, 4, 5, 6, 8, 13].includes(col)) {
          cell.style = {
            ...numberStyle,
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: bgColor }
            }
          };
        } else {
          cell.style = {
            ...dataStyle,
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: bgColor }
            }
          };
        }
      }
      row1.height = 20;
      currentRow++;

      // Row 2: Name + variable salary info
      const row2 = ws.getRow(currentRow);
      const netSalary = emp.calculated_net_salary || 0;

      row2.values = [
        emp.employee_name,
        actualAttendance,
        '-',
        '-',
        '-',
        '-',
        '-',
        '-',
        emp.commission || 0,
        emp.performance_review || 0,
        emp.task_bonus || 0,
        emp.public_holiday_subsidy || 0,
        '-',
        netSalary
      ];

      // Apply name style
      row2.getCell(1).style = {
        font: { bold: true, size: 10 },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        },
        fill: {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: bgColor }
        }
      };

      // Apply styles to other cells
      for (let col = 2; col <= 14; col++) {
        const cell = row2.getCell(col);
        if ([9, 10, 11, 12, 14].includes(col)) {
          cell.style = {
            ...(col === 14 ? netSalaryStyle : numberStyle),
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: bgColor }
            }
          };
        } else {
          cell.style = {
            ...dataStyle,
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: bgColor }
            }
          };
        }
      }
      row2.height = 20;
      currentRow++;

      // Add empty row between employees (except last)
      if (empIdx < employees.length - 1) {
        currentRow++;
      }
    }

    // Add empty rows between shops
    if (shopIdx < shopNames.length - 1) {
      currentRow += 2;
    }
  }

  // Set response headers
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=salary_${year}_${month}.xlsx`);

  // Write to response
  await workbook.xlsx.write(res);
  res.end();
}
