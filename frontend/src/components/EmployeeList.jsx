import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { api } from '../utils/api';

export default function EmployeeList({ shops, positions, onShopsUpdate, onPositionsUpdate }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filterShop, setFilterShop] = useState('');
  const [searchText, setSearchText] = useState('');
  const fileInputRef = useRef(null);

  // Quick add states
  const [showAddShop, setShowAddShop] = useState(false);
  const [showAddPosition, setShowAddPosition] = useState(false);
  const [newShopName, setNewShopName] = useState('');
  const [newPositionName, setNewPositionName] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    shop_id: '',
    position_id: '',
    std_base: '',
    social_security_subsidy: '',
    comp_subsidy: '',
    post_subsidy: ''
  });

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const data = await api.getEmployees();
      setEmployees(data);
    } catch (error) {
      toast.error('加载员工数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.shop_id || !formData.position_id) {
      toast.error('请填写必填项');
      return;
    }

    try {
      if (editingId) {
        await api.updateEmployee(editingId, {
          ...formData,
          std_base: parseFloat(formData.std_base) || 0,
          social_security_subsidy: parseFloat(formData.social_security_subsidy) || 0,
          comp_subsidy: parseFloat(formData.comp_subsidy) || 0,
          post_subsidy: parseFloat(formData.post_subsidy) || 0,
          status: 1
        });
        toast.success('更新成功');
      } else {
        await api.createEmployee({
          ...formData,
          std_base: parseFloat(formData.std_base) || 0,
          social_security_subsidy: parseFloat(formData.social_security_subsidy) || 0,
          comp_subsidy: parseFloat(formData.comp_subsidy) || 0,
          post_subsidy: parseFloat(formData.post_subsidy) || 0,
        });
        toast.success('添加成功');
      }
      setShowForm(false);
      setEditingId(null);
      resetForm();
      fetchEmployees();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleEdit = (emp) => {
    setEditingId(emp.id);
    setFormData({
      name: emp.name,
      shop_id: emp.shop_id,
      position_id: emp.position_id,
      std_base: emp.std_base,
      social_security_subsidy: emp.social_security_subsidy,
      comp_subsidy: emp.comp_subsidy,
      post_subsidy: emp.post_subsidy
    });
    setShowForm(true);
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`确定删除员工"${name}"吗？`)) return;
    try {
      await api.deleteEmployee(id);
      toast.success('删除成功');
      fetchEmployees();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      shop_id: '',
      position_id: '',
      std_base: '',
      social_security_subsidy: '',
      comp_subsidy: '',
      post_subsidy: ''
    });
  };

  // Quick add shop
  const handleAddShop = async () => {
    if (!newShopName.trim()) return;
    try {
      await api.createShop(newShopName.trim());
      setNewShopName('');
      setShowAddShop(false);
      toast.success('门店添加成功');
      onShopsUpdate();
    } catch (error) {
      toast.error(error.message);
    }
  };

  // Quick add position
  const handleAddPosition = async () => {
    if (!newPositionName.trim()) return;
    try {
      await api.createPosition(newPositionName.trim());
      setNewPositionName('');
      setShowAddPosition(false);
      toast.success('岗位添加成功');
      onPositionsUpdate();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const result = await api.importEmployees(file);
      toast.success(`成功导入 ${result.imported} 名员工`);
      fetchEmployees();
      onShopsUpdate();
      onPositionsUpdate();
    } catch (error) {
      toast.error(error.message);
    }
    e.target.value = '';
  };

  const filteredEmployees = employees.filter(emp => {
    if (filterShop && emp.shop_id !== parseInt(filterShop)) return false;
    if (searchText && !emp.name.includes(searchText) && !emp.shop_name?.includes(searchText)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">人员主档管理</h2>
          <p className="text-slate-500 mt-1">管理员工基本信息和默认薪资配置</p>
        </div>
        <div className="flex space-x-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".xlsx,.xls"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center"
          >
            📥 导入Excel
          </button>
          <button
            onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center"
          >
            ➕ 添加员工
          </button>
        </div>
      </div>

      {/* Quick Add Shops/Positions */}
      <div className="grid grid-cols-2 gap-4">
        {/* Quick Add Shop */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-700">门店管理</h3>
            <button
              onClick={() => setShowAddShop(!showAddShop)}
              className="text-blue-500 hover:text-blue-700 text-sm"
            >
              {showAddShop ? '取消' : '+ 新增门店'}
            </button>
          </div>
          {showAddShop && (
            <div className="flex space-x-2 mb-3">
              <input
                type="text"
                value={newShopName}
                onChange={(e) => setNewShopName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddShop()}
                className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="输入门店名称"
              />
              <button
                onClick={handleAddShop}
                className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600"
              >
                添加
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {shops.length === 0 ? (
              <span className="text-sm text-slate-400">暂无门店，请先添加</span>
            ) : (
              shops.map(shop => (
                <span key={shop.id} className="inline-flex items-center px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs font-medium">
                  {shop.name}
                </span>
              ))
            )}
          </div>
        </div>

        {/* Quick Add Position */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-700">岗位管理</h3>
            <button
              onClick={() => setShowAddPosition(!showAddPosition)}
              className="text-blue-500 hover:text-blue-700 text-sm"
            >
              {showAddPosition ? '取消' : '+ 新增岗位'}
            </button>
          </div>
          {showAddPosition && (
            <div className="flex space-x-2 mb-3">
              <input
                type="text"
                value={newPositionName}
                onChange={(e) => setNewPositionName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddPosition()}
                className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="输入岗位名称"
              />
              <button
                onClick={handleAddPosition}
                className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600"
              >
                添加
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {positions.length === 0 ? (
              <span className="text-sm text-slate-400">暂无岗位，请先添加</span>
            ) : (
              positions.map(pos => (
                <span key={pos.id} className="inline-flex items-center px-2.5 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                  {pos.name}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-slate-700 mb-1">搜索</label>
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="输入姓名或门店搜索..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="w-48">
            <label className="block text-sm font-medium text-slate-700 mb-1">门店筛选</label>
            <select
              value={filterShop}
              onChange={(e) => setFilterShop(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">全部门店</option>
              {shops.map(shop => (
                <option key={shop.id} value={shop.id}>{shop.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <span className="text-sm text-slate-500">
              共 {filteredEmployees.length} 名员工
            </span>
          </div>
        </div>
      </div>

      {/* Employee Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">姓名</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">门店</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">岗位</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">基础工资</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">社保补贴</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">综合补贴</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">岗位补助</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-700">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-slate-500">
                    加载中...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-slate-500">
                    暂无员工数据，请先添加员工
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp, idx) => (
                  <tr key={emp.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                    <td className="px-4 py-3 text-sm font-medium text-slate-800">{emp.name}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{emp.shop_name}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {emp.position_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-slate-600">{emp.std_base?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm text-right text-slate-600">{emp.social_security_subsidy?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm text-right text-slate-600">{emp.comp_subsidy?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm text-right text-slate-600">{emp.post_subsidy?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleEdit(emp)}
                        className="text-blue-600 hover:text-blue-800 mr-3 text-sm"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => handleDelete(emp.id, emp.name)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800">
                {editingId ? '编辑员工' : '添加员工'}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  姓名 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="输入员工姓名"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    门店 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex space-x-2">
                    <select
                      value={formData.shop_id}
                      onChange={(e) => setFormData({ ...formData, shop_id: e.target.value })}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">选择门店</option>
                      {shops.map(shop => (
                        <option key={shop.id} value={shop.id}>{shop.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        document.getElementById('quickAddShopInput').classList.toggle('hidden');
                        document.getElementById('quickAddShopInput').querySelector('input').focus();
                      }}
                      className="px-2 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 text-sm"
                      title="新增门店"
                    >
                      +
                    </button>
                  </div>
                  <div id="quickAddShopInput" className="hidden mt-2 flex space-x-2">
                    <input
                      type="text"
                      placeholder="输入门店名称"
                      className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && e.target.value.trim()) {
                          api.createShop(e.target.value.trim()).then(() => {
                            toast.success('门店添加成功');
                            e.target.value = '';
                            document.getElementById('quickAddShopInput').classList.add('hidden');
                            onShopsUpdate();
                          }).catch(err => toast.error(err.message));
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        const input = e.target.parentElement.querySelector('input');
                        if (input.value.trim()) {
                          api.createShop(input.value.trim()).then(() => {
                            toast.success('门店添加成功');
                            input.value = '';
                            document.getElementById('quickAddShopInput').classList.add('hidden');
                            onShopsUpdate();
                          }).catch(err => toast.error(err.message));
                        }
                      }}
                      className="px-3 py-1.5 bg-indigo-500 text-white text-sm rounded-lg hover:bg-indigo-600"
                    >
                      确定
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    岗位 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex space-x-2">
                    <select
                      value={formData.position_id}
                      onChange={(e) => setFormData({ ...formData, position_id: e.target.value })}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">选择岗位</option>
                      {positions.map(pos => (
                        <option key={pos.id} value={pos.id}>{pos.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        document.getElementById('quickAddPosInput').classList.toggle('hidden');
                        document.getElementById('quickAddPosInput').querySelector('input').focus();
                      }}
                      className="px-2 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                      title="新增岗位"
                    >
                      +
                    </button>
                  </div>
                  <div id="quickAddPosInput" className="hidden mt-2 flex space-x-2">
                    <input
                      type="text"
                      placeholder="输入岗位名称"
                      className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && e.target.value.trim()) {
                          api.createPosition(e.target.value.trim()).then(() => {
                            toast.success('岗位添加成功');
                            e.target.value = '';
                            document.getElementById('quickAddPosInput').classList.add('hidden');
                            onPositionsUpdate();
                          }).catch(err => toast.error(err.message));
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        const input = e.target.parentElement.querySelector('input');
                        if (input.value.trim()) {
                          api.createPosition(input.value.trim()).then(() => {
                            toast.success('岗位添加成功');
                            input.value = '';
                            document.getElementById('quickAddPosInput').classList.add('hidden');
                            onPositionsUpdate();
                          }).catch(err => toast.error(err.message));
                        }
                      }}
                      className="px-3 py-1.5 bg-green-500 text-white text-sm rounded-lg hover:bg-green-600"
                    >
                      确定
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">基础工资</label>
                  <input
                    type="number"
                    value={formData.std_base}
                    onChange={(e) => setFormData({ ...formData, std_base: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">社保补贴</label>
                  <input
                    type="number"
                    value={formData.social_security_subsidy}
                    onChange={(e) => setFormData({ ...formData, social_security_subsidy: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">综合补贴</label>
                  <input
                    type="number"
                    value={formData.comp_subsidy}
                    onChange={(e) => setFormData({ ...formData, comp_subsidy: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">岗位补助</label>
                  <input
                    type="number"
                    value={formData.post_subsidy}
                    onChange={(e) => setFormData({ ...formData, post_subsidy: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setEditingId(null); }}
                  className="px-4 py-2 text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  {editingId ? '更新' : '添加'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
