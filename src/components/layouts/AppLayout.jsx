import React, { createContext, useState } from 'react'
import Sidebar from './Sidebar'
import { Outlet, useLocation } from 'react-router-dom'
import Topbar from './Topbar'

export const SidebarContext = createContext()

const AppLayout = ({children}) => {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  
  return (
    <SidebarContext.Provider value={{ collapsed, setCollapsed }}>
      <div className={`flex min-h-screen ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Sidebar />
        <div className={`flex-1 flex flex-col ${collapsed ? 'sidebar-collapsed-content' : ''}`}>
          <Topbar currentPath={location.pathname} />
          <main className='p-6 bg-gray-50 flex-1 overflow-auto'>
            {children ?? <Outlet />}
          </main>
        </div>
      </div>
    </SidebarContext.Provider>
  )
}

export default AppLayout
