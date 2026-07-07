import { useState, useEffect } from 'react'
import { Toaster, toast } from 'react-hot-toast'
import { api } from './utils/api'
import EmployeeList from './components/EmployeeList'
import MonthlyEntry from './components/MonthlyEntry'
import ExportHistory from './components/ExportHistory'
import Settings from './components/Settings'

function App() {
  const [activeTab, setActiveTab] = useState('entry')
  const [shops, setShops] = useState([])
  const [positions, setPositions] = useState([])

  useEffect(() => {
    fetchShops()
    fetchPositions()
  }, [])

  const fetchShops = async () => {
    try {
      const data = await api.getShops()
      setShops(data)
    } catch (error) {
      toast.error('加载门店数据失败')
    }
  }

  const fetchPositions = async () => {
    try {
      const data = await api.getPositions()
      setPositions(data)
    } catch (error) {
      toast.error('加载岗位数据失败')
    }
  }

  const tabs = [
    { id: 'entry', label: '工资录入', icon: '📝' },
    { id: 'employees', label: '人员管理', icon: '👥' },
    { id: 'export', label: '导出报表', icon: '📊' },
    { id: 'settings', label: '系统设置', icon: '⚙️' }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Toaster position="top-right" />

      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                <span className="text-white text-xl">💰</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">工资管理系统</h1>
                <p className="text-xs text-slate-500">Salary Management System</p>
              </div>
            </div>

            <nav className="flex space-x-1 bg-slate-100 p-1 rounded-xl">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <span className="mr-2">{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-fadeIn">
          {activeTab === 'entry' && (
            <MonthlyEntry
              shops={shops}
              positions={positions}
              onRefresh={fetchShops}
            />
          )}
          {activeTab === 'employees' && (
            <EmployeeList
              shops={shops}
              positions={positions}
              onShopsUpdate={fetchShops}
              onPositionsUpdate={fetchPositions}
            />
          )}
          {activeTab === 'export' && (
            <ExportHistory shops={shops} />
          )}
          {activeTab === 'settings' && (
            <Settings onShopsUpdate={fetchShops} onPositionsUpdate={fetchPositions} />
          )}
        </div>
      </main>
    </div>
  )
}

export default App
