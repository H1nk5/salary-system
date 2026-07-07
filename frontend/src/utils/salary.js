/**
 * 工资计算公式（基于华联城工资表结构）
 *
 * 实发工资 = (基础 + 社保补贴 + 综合补贴)
 *          + 岗位补助 + 全勤 + 绩效考核 + 任务奖 + 公休补助 + 提成
 *          + 无投诉奖 + 无错误奖 + 岗位补贴 + 其他补助
 *          - 请假扣款 - 漏卡/迟到扣款
 *
 * 请假扣款 = (基础工资 + 社保补贴 + 综合补贴) ÷ 应出勤天数 × 请假天数
 */
export function calculateNetSalary(employee, workDaysPerMonth = 26) {
  const {
    std_base = 0,
    social_security_subsidy = 0,
    comp_subsidy = 0,
    post_subsidy = 0,
    actual_attendance = 0,
    leave_days = 0,
    full_attendance_bonus = 0,
    performance_review = 0,
    task_bonus = 0,
    public_holiday_subsidy = 0,
    late_missed_clockin = 0,
    commission = 0,
    no_complaint_bonus = 0,  // 无投诉奖
    no_error_bonus = 0,      // 无错误奖
    position_subsidy = 0,    // 岗位补贴
    other_bonus = 0,         // 其他补助
  } = employee;

  // 标准基本工资
  const totalBase = std_base + social_security_subsidy + comp_subsidy;

  // 请假扣款 = 基本工资 ÷ 应出勤天数 × 请假天数
  const leaveDeduction = workDaysPerMonth > 0
    ? (totalBase / workDaysPerMonth) * leave_days
    : 0;

  // 实发工资
  const netSalary = totalBase
    + post_subsidy
    + full_attendance_bonus
    + performance_review
    + task_bonus
    + public_holiday_subsidy
    + commission
    + no_complaint_bonus
    + no_error_bonus
    + position_subsidy
    + other_bonus
    - leaveDeduction
    - late_missed_clockin;

  return Math.max(0, Math.round(netSalary * 100) / 100);
}

/**
 * Format currency for display
 */
export function formatCurrency(value) {
  if (value === null || value === undefined) return '-';
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
  }).format(value);
}

/**
 * Format number for display
 */
export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined) return '-';
  return Number(value).toFixed(decimals);
}

/**
 * Generate month options
 */
export function getMonthOptions() {
  return Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: `${i + 1}月`
  }));
}

/**
 * Generate year options (current year ± 2)
 */
export function getYearOptions() {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: 5 }, (_, i) => ({
    value: currentYear - 2 + i,
    label: `${currentYear - 2 + i}年`
  }));
}
