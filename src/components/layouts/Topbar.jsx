import { UserOutlined } from '@ant-design/icons';
import { Avatar, Dropdown, Typography } from 'antd';
import React from 'react';
import { useContext } from 'react';
import { SidebarContext } from './AppLayout';

const { Text } = Typography;

const Topbar = ({ currentPath }) => {
  const { collapsed } = useContext(SidebarContext);
  const getPageTitle = (path) => {
    if (path === '/') return 'Dashboard';
    if (path.startsWith('/inventory')) {
      return 'Inventory';
    }
    if (path.startsWith('/patches')) {
      return 'Patches';
    }
    if (path.startsWith('/threats')) {
      return 'Threats';
    }
    if (path.startsWith('/som')) return 'SOM';
    return 'Dashboard';
  };

  const menu = {
    items: [
      { label: 'Profile', key: 'profile' },
      { label: 'Settings', key: 'settings' },
      { type: 'divider' },
      { label: 'Logout', key: 'logout', danger: true }
    ]
  }

  return (
    <header className={`flex items-center justify-between px-6 py-1 bg-gradient-to-r from-slate-50 to-blue-50/50 shadow-lg border-b border-slate-200 transition-all duration-300 `}>
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-3">
          <div className={`w-1 h-8 bg-gradient-to-b rounded-full transition-all duration-300 ${collapsed ? 'bg-blue-500' : 'bg-indigo-500'}`} />
          <div className="min-w-0">
            <Text className="text-2xl font-bold text-slate-800 truncate block" title={getPageTitle(currentPath)}>
              {getPageTitle(currentPath)}
            </Text>

          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Dropdown
          // menu={menu}
          placement="bottomRight"
          trigger={['click']}
          dropdownRender={(menu) => (
            <div className="p-2 bg-white rounded-lg shadow-xl border border-slate-100">
              {menu}
            </div>
          )}
        >
          <div className="flex items-center gap-2 cursor-pointer p-2 hover:bg-slate-100 rounded-lg transition-all duration-200 group">
            <Avatar
              icon={<UserOutlined />}
              size="large"
              className="border-2 border-slate-200 group-hover:border-indigo-400 transition-all duration-200"
              style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
            />
            <div className="hidden sm:block">
              <Text className="font-medium text-slate-800 text-sm">Admin</Text>
              <Text type="secondary" className="text-xs block">Administrator</Text>
            </div>
          </div>
        </Dropdown>
      </div>
    </header>
  )
}

export default Topbar