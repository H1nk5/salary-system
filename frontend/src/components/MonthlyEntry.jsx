import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { api } from '../utils/api';
import { calculateNetSalary, formatCurrency, getYearOptions, getMonthOptions } from '../utils/salary';

export default function MonthlyEntry({ shops, positions }) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [workDays, setWorkDays] = useState(26);
  const searchRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchEmployees();
    fetchSettings();
  }, []);

  useEffect(() => {
    fetchSalaryData();
  }, [year, month]);

  useEffect(() => {
    // Close dropdown when clicking outside
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchEmployees = async () => {
    try {
      const data = await api.getEmployees({ status: 1 });
      setEmployees(data);
    } catch (error) {
      toast.error('加载员工数据失败');
    }
  };

  const fetchSettings = async () => {
    try {
      const settings = await api.getSettings();
      if (settings.work_days_per_month) {
        setWorkDays(parseInt(settings.work_days_per_month));
      }
    } catch (error) {
      console.error('Failed to fetch settings');
    }
  };

  const fetchSalaryData = async () => {
    setLoading(true);
    try {
      const data = await api.getSalary(year, month);
      setRecords(data);
    } catch (error) {
      toast.error('加载工资数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleInitMonth = async (source) => {
    try {
      const result = await api.initMonth(year, month, source);
      toast.success(`已初始化 ${result.count} 名员工数据`);
      fetchSalaryData();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleAddEmployee = (emp) => {
    // Check if already exists
    if (records.find(r => r.employee_id === emp.id)) {
      toast.error('该员工已在列表中');
      return;
    }

    const newRecord = {
      employee_id: emp.id,
      employee_name: emp.name,
      shop_id: emp.shop_id,
      shop_name: emp.shop_name,
      position_name: emp.position_name,
      std_base: emp.std_base,
      social_security_subsidy: emp.social_security_subsidy,
      comp_subsidy: emp.comp_subsidy,
      post_subsidy: emp.post_subsidy,
      actual_attendance: workDays,
      public_holidays: 0,
      leave_days: 0,
      full_attendance_bonus: 0,
      performance_review: 0,
      task_bonus: 0,
      public_holiday_subsidy: 0,
      late_missed_clockin: 0,
      commission: 0,
      no_complaint_bonus: 0,
      no_error_bonus: 0,
      position_subsidy: 0,
      other_bonus: 0,
      calculated_net_salary: 0
    };

    // Calculate initial salary
    newRecord.calculated_net_salary = calculateNetSalary(newRecord, workDays);

    setRecords([...records, newRecord]);
    setSearchText('');
    setShowDropdown(false);
  };

  const handleCellChange = useCallback((index, field, value) => {
    setRecords(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: parseFloat(value) || 0
      };
      // Recalculate net salary
      updated[index].calculated_net_salary = calculateNetSalary(updated[index], workDays);
      return updated;
    });
  }, [workDays]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.saveSalary(year, month, records);
      toast.success('保存成功');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveEmployee = (index) => {
    setRecords(records.filter((_, i) => i !== index));
  };

  const filteredEmployees = employees.filter(emp => {
    if (!searchText) return false;
    const search = searchText.toLowerCase();
    return (
      emp.name.toLowerCase().includes(search) ||
      emp.shop_name?.toLowerCase().includes(search) ||
      emp.position_name?.toLowerCase().includes(search)
    );
  });

  // Group records by shop
  const groupedRecords = records.reduce((groups, record, idx) => {
    const shopName = record.shop_name || '未分配门店';
    if (!groups[shopName]) {
      groups[shopName] = [];
    }
    groups[shopName].push({ ...record, _index: idx });
    return groups;
  }, {});

  const yearOptions = getYearOptions();
  const monthOptions = getMonthOptions();

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">年份</label>
              <select
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {yearOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">月份</label>
              <select
                value={month}
                onChange={(e) => setMonth(parseInt(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {monthOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end space-x-2">
              <button
                onClick={() => handleInitMonth('profiles')}
                className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors text-sm"
              >
                📋 从主档初始化
              </button>
              <button
                onClick={() => handleInitMonth('previous')}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors text-sm"
              >
                📅 导入上月数据
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Search Employee */}
            <div className="relative" ref={dropdownRef}>
              <label className="block text-sm font-medium text-slate-700 mb-1">快速添加员工</label>
              <input
                ref={searchRef}
                type="text"
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                placeholder="输入姓名、门店或岗位搜索..."
                className="w-64 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {showDropdown && filteredEmployees.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                  {filteredEmployees.map(emp => (
                    <div
                      key={emp.id}
                      onClick={() => handleAddEmployee(emp)}
                      className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-slate-100 last:border-0"
                    >
                      <div className="font-medium text-slate-800">{emp.name}</div>
                      <div className="text-sm text-slate-500">
                        {emp.shop_name} · {emp.position_name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleSave}
              disabled={saving || records.length === 0}
              className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {saving ? '⏳ 保存中...' : '💾 保存数据'}
            </button>
          </div>
        </div>
      </div>

      {/* Salary Table */}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mb-4"></div>
          <p className="text-slate-500">加载中...</p>
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="text-6xl mb-4">📝</div>
          <h3 className="text-xl font-semibold text-slate-800 mb-2">暂无工资数据</h3>
          <p className="text-slate-500 mb-6">请点击上方按钮初始化本月数据，或手动添加员工</p>
          <div className="flex justify-center space-x-4">
            <button
              onClick={() => handleInitMonth('profiles')}
              className="px-6 py-3 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors"
            >
              📋 从人员主档初始化
            </button>
            <button
              onClick={() => handleInitMonth('previous')}
              className="px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
            >
              📅 导入上月数据
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedRecords).map(([shopName, shopRecords]) => (
            <div key={shopName} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              {/* Shop Header */}
              <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800">{shopName}</h3>
                <p className="text-sm text-slate-500">{shopRecords.length} 名员工</p>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-2 py-2 text-left font-semibold text-slate-700 w-8">#</th>
                      <th className="px-2 py-2 text-left font-semibold text-slate-700">岗位</th>
                      <th className="px-2 py-2 text-left font-semibold text-slate-700">姓名</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">出勤</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">请假</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">基础</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">社保</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">综合</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">岗位补助</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">全勤</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">提成</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">绩效</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">任务奖</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">公休补助</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">无投诉奖</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">无错误奖</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">岗位补贴</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700">漏卡/迟到</th>
                      <th className="px-2 py-2 text-right font-semibold text-slate-700 bg-blue-50">实发工资</th>
                      <th className="px-2 py-2 text-center font-semibold text-slate-700 w-8">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shopRecords.map((record, idx) => {
                      const globalIdx = record._index;
                      return (
                        <tr key={record.employee_id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                          <td className="px-2 py-1.5 text-slate-500 text-xs">{idx + 1}</td>
                          <td className="px-2 py-1.5">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                              {record.position_name}
                            </span>
                          </td>
                          <td className="px-2 py-1.5 font-medium text-slate-800 text-xs">{record.employee_name}</td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.actual_attendance}
                              onChange={(e) => handleCellChange(globalIdx, 'actual_attendance', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.5" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.leave_days}
                              onChange={(e) => handleCellChange(globalIdx, 'leave_days', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.5" />
                          </td>
                          <td className="px-2 py-1.5 text-right text-slate-600 text-xs">{record.std_base?.toFixed(0)}</td>
                          <td className="px-2 py-1.5 text-right text-slate-600 text-xs">{record.social_security_subsidy?.toFixed(0)}</td>
                          <td className="px-2 py-1.5 text-right text-slate-600 text-xs">{record.comp_subsidy?.toFixed(0)}</td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.post_subsidy}
                              onChange={(e) => handleCellChange(globalIdx, 'post_subsidy', e.target.value)}
                              className="w-14 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.full_attendance_bonus}
                              onChange={(e) => handleCellChange(globalIdx, 'full_attendance_bonus', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.commission}
                              onChange={(e) => handleCellChange(globalIdx, 'commission', e.target.value)}
                              className="w-16 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.performance_review}
                              onChange={(e) => handleCellChange(globalIdx, 'performance_review', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.task_bonus}
                              onChange={(e) => handleCellChange(globalIdx, 'task_bonus', e.target.value)}
                              className="w-14 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.public_holiday_subsidy}
                              onChange={(e) => handleCellChange(globalIdx, 'public_holiday_subsidy', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.no_complaint_bonus || 0}
                              onChange={(e) => handleCellChange(globalIdx, 'no_complaint_bonus', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.no_error_bonus || 0}
                              onChange={(e) => handleCellChange(globalIdx, 'no_error_bonus', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.position_subsidy || 0}
                              onChange={(e) => handleCellChange(globalIdx, 'position_subsidy', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5">
                            <input type="number" value={record.late_missed_clockin}
                              onChange={(e) => handleCellChange(globalIdx, 'late_missed_clockin', e.target.value)}
                              className="w-12 px-1 py-0.5 text-right text-xs border border-transparent rounded hover:border-slate-300 focus:border-blue-500 bg-transparent"
                              step="0.01" />
                          </td>
                          <td className="px-2 py-1.5 text-right font-bold text-blue-600 bg-blue-50/50 text-xs">
                            {formatCurrency(record.calculated_net_salary)}
                          </td>
                          <td className="px-2 py-1.5 text-center">
                            <button onClick={() => handleRemoveEmployee(globalIdx)}
                              className="text-red-500 hover:text-red-700 text-xs" title="移除">✕</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-semibold">
                      <td colSpan="18" className="px-2 py-2 text-right text-slate-700 text-xs">合计：</td>
                      <td className="px-2 py-2 text-right text-blue-700 bg-blue-50 text-xs">
                        {formatCurrency(shopRecords.reduce((sum, r) => sum + (r.calculated_net_salary || 0), 0))}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ))}

          {/* Total */}
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold">本月工资总计</h3>
                <p className="text-blue-100">{records.length} 名员工</p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold">
                  {formatCurrency(records.reduce((sum, r) => sum + (r.calculated_net_salary || 0), 0))}
                </div>
                <div className="text-blue-100">
                  平均 {formatCurrency(records.reduce((sum, r) => sum + (r.calculated_net_salary || 0), 0) / records.length)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
