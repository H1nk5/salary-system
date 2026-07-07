import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { api } from '../utils/api';
import { formatCurrency, getYearOptions, getMonthOptions } from '../utils/salary';

export default function ExportHistory({ shops }) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, [year, month]);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const data = await api.getDashboard(year, month);
      setDashboard(data);
    } catch (error) {
      toast.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const url = api.getExportUrl(year, month);
    window.open(url, '_blank');
  };

  const yearOptions = getYearOptions();
  const monthOptions = getMonthOptions();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">报表导出与历史</h2>
          <p className="text-slate-500 mt-1">查看月度工资汇总并导出 Excel 报表</p>
        </div>
        <button
          onClick={handleExport}
          disabled={!dashboard || dashboard.monthRecords === 0}
          className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center shadow-lg shadow-green-500/25"
        >
          📥 导出 Excel 报表
        </button>
      </div>

      {/* Month Selector */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center space-x-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">年份</label>
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {monthOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mb-4"></div>
          <p className="text-slate-500">加载中...</p>
        </div>
      ) : dashboard ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">在职员工</p>
                  <p className="text-3xl font-bold text-slate-800 mt-1">{dashboard.totalEmployees}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <span className="text-2xl">👥</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">本月已录入</p>
                  <p className="text-3xl font-bold text-indigo-600 mt-1">{dashboard.monthRecords}</p>
                </div>
                <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                  <span className="text-2xl">📝</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">本月工资总额</p>
                  <p className="text-3xl font-bold text-green-600 mt-1">
                    {formatCurrency(dashboard.monthTotal)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <span className="text-2xl">💰</span>
                </div>
              </div>
            </div>
          </div>

          {/* Shop Breakdown */}
          {dashboard.byShop && dashboard.byShop.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800">门店明细</h3>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">门店</th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">人数</th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">工资合计</th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">人均</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboard.byShop.map((shop, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                      <td className="px-6 py-4 font-medium text-slate-800">{shop.shop_name}</td>
                      <td className="px-6 py-4 text-right text-slate-600">{shop.count}</td>
                      <td className="px-6 py-4 text-right font-medium text-slate-800">
                        {formatCurrency(shop.total)}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-600">
                        {formatCurrency(shop.total / shop.count)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-semibold">
                    <td className="px-6 py-4 text-slate-800">合计</td>
                    <td className="px-6 py-4 text-right text-slate-800">{dashboard.monthRecords}</td>
                    <td className="px-6 py-4 text-right text-green-700">
                      {formatCurrency(dashboard.monthTotal)}
                    </td>
                    <td className="px-6 py-4 text-right text-slate-800">
                      {formatCurrency(dashboard.monthRecords > 0 ? dashboard.monthTotal / dashboard.monthRecords : 0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* No Data State */}
          {dashboard.monthRecords === 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
              <div className="text-6xl mb-4">📊</div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">暂无{year}年{month}月工资数据</h3>
              <p className="text-slate-500">请先在"工资录入"页面录入本月数据</p>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
