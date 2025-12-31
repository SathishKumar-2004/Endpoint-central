import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Som from './pages/Som'
import AppLayout from './components/layouts/AppLayout'
import InventoryComputers from './pages/Inventory/InventoryComputers'
import InventoryComputerDetail from './pages/Inventory/InventoryComputerDetail'
import InventorySoftwares from './pages/Inventory/InventorySoftwares'
import InventoryHardwares from './pages/Inventory/InventoryHardwares'
import InventoryScanComputers from './pages/Inventory/InventoryScanComputers'
import InventoryProhibitedSoftware from './pages/Inventory/InventoryProhibitedSoftware'
import InventoryLicensedSoftware from './pages/Inventory/InventoryLicensedSoftware'
import Patches from './pages/Patch/Patches'
import PatchSystems from './pages/Patch/PatchSystems'
import PatchDeploymentPolicies from './pages/Patch/PatchDeploymentPolicies'
import PatchDB from './pages/Patch/PatchDB'
import PatchScan from './pages/Patch/PatchScan'
import Vulnerabilities from './pages/Threats/Vulnerabilities'
import VulnerableSystems from './pages/Threats/VulnerableSystems'
import Misconfigurations from './pages/Threats/Misconfigurations'
import MisconfiguredSystems from './pages/Threats/MisconfiguredSystems'
import SystemThreats from './pages/Threats/SystemThreats'
import DownloadedPatches from './pages/Patch/DownloadedPatches'
import SystemPatches from './pages/Patch/SystemPatches'
import APDTasks from './pages/Patch/APDTasks'
import Configurations from './pages/Patch/Configurations'
import axios from 'axios'

axios.interceptors.request.use((config) => {
  config.headers['ngrok-skip-browser-warning'] = 'true';  
  return config;
});


const App = () => {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Dashboard/>}/>
        <Route path="/som" element={<Som/>}/>
        <Route path="/inventory/computers" element={<InventoryComputers />} />
        <Route path="/inventory/computers/:resid" element={<InventoryComputerDetail />} />
        <Route path="/inventory/software/" element={<InventorySoftwares/>} />
        <Route path="/inventory/hardware/" element={<InventoryHardwares/>}/>
        <Route path="/inventory/scans" element={<InventoryScanComputers/>}/>
        <Route path="/inventory/prohibitedsw" element={<InventoryProhibitedSoftware/>}/>
        <Route path="/inventory/licenses" element={<InventoryLicensedSoftware/>}/>
        <Route path="/patches" element={<Patches/>}/>
        <Route path="/patches/systems" element={<PatchSystems/>}/>
        <Route path="/patches/policies" element={<PatchDeploymentPolicies/>}/>
        <Route path="/patches/updatedb" element={<PatchDB/>}/>
        <Route path="/patches/scan" element={<PatchScan/>}/>
        <Route path="/patches/downloadedpatches" element={<DownloadedPatches/>}/>
        <Route path="/patches/APDTasks" element={<APDTasks/>}/>
        <Route path="/patches/configurations" element={<Configurations/>}/>
        <Route path="/patches/systems/:resourceId" element={<SystemPatches/>}/>
        <Route path="/threats/vulnerabilities" element={<Vulnerabilities/>}/>
        <Route path="/threats/vulnerablesystems" element={<VulnerableSystems/>}/>
        <Route path="/threats/misconfigurations" element={<Misconfigurations/>}/>
        <Route path="/threats/misconfiguredsystems" element={<MisconfiguredSystems/>}/>
        <Route path="/threats/systemthreats" element={<SystemThreats/>}/>
      </Routes>
    </AppLayout>
  )
}

export default App