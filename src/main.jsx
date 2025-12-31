import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import 'antd/dist/reset.css'
import { SomProvider } from './context/SomContext'
import { Inventoryprovider } from './context/InventoryContext'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
    <SomProvider>
      <Inventoryprovider>
        <App />
      </Inventoryprovider>

    </SomProvider>
    </BrowserRouter>
  </React.StrictMode>
)