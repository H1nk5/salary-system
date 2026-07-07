import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { api } from '../utils/api';

export default function Settings({ onShopsUpdate, onPositionsUpdate }) {
  const [settings, setSettings] = useState({
    work_days_per_month: '26',
    shop_name: '华联城'
  });
  const [newShop, setNewShop] = useState('');
  const [newPosition, setNewPosition] = useState('');
  const [shops, setShops] = useState([]);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [settingsData, shopsData, positionsData] = await Promise.all([
        api.getSettings(),
        api.getShops(),
        api.getPositions()
      ]);
      setSettings(settingsData);
      setShops(shopsData);
      setPositions(positionsData);
    } catch (error) {
      toast.error('加载设置失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      await api.updateSettings(settings);
      toast.success('设置已保存');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleAddShop = async () => {
    if (!newShop.trim()) return;
    try {
      await api.createShop(newShop.trim());
      setNewShop('');
      toast.success('门店添加成功');
      const data = await api.getShops();
      setShops(data);
      // Notify parent component
      if (onShopsUpdate) onShopsUpdate();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleDeleteShop = async (id, name) => {
    if (!confirm(`确定删除门店"${name}"吗？`)) return;
    try {
      await api.deleteShop(id);
      toast.success('门店删除成功');
      const data = await api.getShops();
      setShops(data);
      // Notify parent component
      if (onShopsUpdate) onShopsUpdate();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleAddPosition = async () => {
    if (!newPosition.trim()) return;
    try {
      await api.createPosition(newPosition.trim());
      setNewPosition('');
      toast.success('岗位添加成功');
      const data = await api.getPositions();
      setPositions(data);
      // Notify parent component
      if (onPositionsUpdate) onPositionsUpdate();
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">系统设置</h2>
        <p className="text-slate-500 mt-1">配置工资计算参数和基础数据</p>
      </div>

      {/* Work Days Setting */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">工资计算参数</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              每月应出勤天数
            </label>
            <div className="flex items-center space-x-3">
              <input
                type="number"
                value={settings.work_days_per_month}
                onChange={(e) => setSettings({ ...settings, work_days_per_month: e.target.value })}
                className="w-32 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                min="1"
                max="31"
              />
              <span className="text-slate-500">天/月</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">用于计算基本工资的出勤比例</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              公司/门店名称
            </label>
            <input
              type="text"
              value={settings.shop_name}
              onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="华联城"
            />
            <p className="text-xs text-slate-400 mt-1">导出 Excel 时显示的公司名称</p>
          </div>
        </div>

        <div className="mt-6">
          <button
            onClick={handleSaveSettings}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            💾 保存设置
          </button>
        </div>
      </div>

      {/* Shops Management */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">门店管理</h3>
        <div className="flex space-x-3 mb-4">
          <input
            type="text"
            value={newShop}
            onChange={(e) => setNewShop(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddShop()}
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="输入新门店名称"
          />
          <button
            onClick={handleAddShop}
            className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors"
          >
            ➕ 添加
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {shops.map(shop => (
            <div
              key={shop.id}
              className="flex items-center justify-between px-4 py-3 bg-slate-50 rounded-lg border border-slate-200"
            >
              <span className="text-sm font-medium text-slate-700">{shop.name}</span>
              <button
                onClick={() => handleDeleteShop(shop.id, shop.name)}
                className="text-red-500 hover:text-red-700 text-sm"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Positions Management */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">岗位管理</h3>
        <div className="flex space-x-3 mb-4">
          <input
            type="text"
            value={newPosition}
            onChange={(e) => setNewPosition(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddPosition()}
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="输入新岗位名称"
          />
          <button
            onClick={handleAddPosition}
            className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors"
          >
            ➕ 添加
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {positions.map(pos => (
            <span
              key={pos.id}
              className="inline-flex items-center px-3 py-1.5 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
            >
              {pos.name}
            </span>
          ))}
        </div>
      </div>

      {/* Formula Reference */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-blue-800 mb-4">📐 工资计算公式参考</h3>
        <div className="space-y-3 text-sm text-blue-700">
          <div className="flex items-start">
            <span className="font-medium mr-2">标准基本工资 =</span>
            <span>基础工资 + 社保补贴 + 综合补贴</span>
          </div>
          <div className="flex items-start">
            <span className="font-medium mr-2">请假扣款 =</span>
            <span>标准基本工资 ÷ 应出勤天数 × 请假天数</span>
          </div>
          <div className="flex items-start">
            <span className="font-medium mr-2">实发工资 =</span>
            <span>标准基本工资 + 岗位补助 + 全勤 + 绩效 + 任务奖 + 公休补助 + 提成 + 无投诉奖 + 无错误奖 + 岗位补贴 - 请假扣款 - 漏卡/迟到</span>
          </div>
          <div className="mt-4 pt-4 border-t border-blue-200">
            <h4 className="font-semibold mb-2">各岗位特殊项目：</h4>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li><strong>课长/管理层</strong>：岗位补助(1000)、公休补助、任务奖(可为负)</li>
              <li><strong>刀手/技术岗</strong>：岗位补助(800)、公休补助</li>
              <li><strong>收银/客服</strong>：无投诉奖、无错误奖、岗位补贴</li>
              <li><strong>装卸工/课助</strong>：公休补助(60-90)</li>
              <li><strong>促销员</strong>：仅基础工资，无其他补贴</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
