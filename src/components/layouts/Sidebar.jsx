import React, { useState, useContext, useEffect } from "react";
import {
  AppstoreOutlined,
  DashboardOutlined,
  HddOutlined,
  SafetyCertificateOutlined,
  BugOutlined,
} from "@ant-design/icons";
import { Layout, Menu } from "antd";
import { Link, useLocation } from "react-router-dom";
import { SidebarContext } from "./AppLayout";

const { Sider } = Layout;

const Sidebar = () => {
  const { pathname } = useLocation();
  const { collapsed, setCollapsed } = useContext(SidebarContext);
  const [openKeys, setOpenKeys] = useState([]);

  const items = [
    {
      key: "/",
      icon: <DashboardOutlined />,
      label: <Link to="/">Dashboard</Link>,
    },
    {
      key: "/som",
      icon: <AppstoreOutlined />,
      label: <Link to="/som">SOM</Link>,
    },
    {
      key: "/inventory",
      icon: <HddOutlined />,
      label: "Inventory",
      children: [
        { key: "/inventory/computers", label: <Link to="/inventory/computers">Computers</Link> },
        { key: "/inventory/software", label: <Link to="/inventory/software">Software</Link> },
        { key: "/inventory/hardware", label: <Link to="/inventory/hardware">Hardware</Link> },
        { key: "/inventory/scans", label: <Link to="/inventory/scans">Scan System</Link> },
        { key: "/inventory/prohibitedsw", label: <Link to="/inventory/prohibitedsw">Prohibited Software</Link> },
        { key: "/inventory/licenses", label: <Link to="/inventory/licenses">Licenses</Link> },
      ],
    },
    {
      key: "/patches",
      icon: <SafetyCertificateOutlined />,
      label: "Patches",
      children: [
        { key: "/patches", label: <Link to="/patches">All Patches</Link> },
        { key: "/patches/systems", label: <Link to="/patches/systems">Patch Systems</Link> },
        { key: "/patches/scan", label: <Link to="/patches/scan">Patch Scan</Link> },
        { key: "/patches/downloadedpatches", label: <Link to="/patches/downloadedpatches">Downloaded Patches</Link> },
        { key: "/patches/APDTasks", label: <Link to="/patches/APDTasks">Automatic Patch Deployment</Link> },
        { key: "/patches/policies", label: <Link to="/patches/policies">Policies</Link> },
        { key: "/patches/updatedb", label: <Link to="/patches/updatedb">DB Status</Link> },
        { key: "/patches/configurations", label: <Link to="/patches/configurations">Configurations</Link> },
      ],
    },
    {
      key: "/threats",
      icon: <BugOutlined />,
      label: "Threats",
      children: [
        { key: "/threats/vulnerabilities", label: <Link to="/threats/vulnerabilities">Vulnerabilities</Link> },
        { key: "/threats/vulnerablesystems", label: <Link to="/threats/vulnerablesystems">Vulnerable Systems</Link> },
        { key: "/threats/misconfigurations", label: <Link to="/threats/misconfigurations">MisConfigurations</Link> },
        { key: "/threats/misconfiguredsystems", label: <Link to="/threats/misconfiguredsystems">MisConfigured Systems</Link> },
        { key: "/threats/systemthreats", label: <Link to="/threats/systemthreats">System Threats</Link> },
      ],
    },
  ];
  useEffect(() => {
    const currentPath = pathname;
    const parentKey = items.find(item =>
      item.children?.some(child => currentPath.startsWith(child.key))
    )?.key;

    if (parentKey && !openKeys.includes(parentKey)) {
      setOpenKeys([parentKey]);
    }
  }, [pathname]);
  const onOpenChange = (keys) => {
    const latestOpenKey = keys.find(key => !openKeys.includes(key));
    if (items.some(item => item.children && latestOpenKey === item.key)) {
      setOpenKeys(latestOpenKey ? [latestOpenKey] : []);
    } else {
      setOpenKeys(keys.slice(-1));
    }
  };

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={setCollapsed}
      width={256}
      theme="dark"
      style={{
        height: "100vh",
        position: "sticky",
        top: 0,
        left: 0,
        boxShadow: collapsed ? "4px 0 12px rgba(0,0,0,0.15)" : "none"
      }}
    >
      <div
        style={{
          height: 64,
          padding: "0 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          borderBottom: "1px solid #303030",
          background: "linear-gradient(135deg, #1f2937 0%, #111827 100%)",
          color: "#fff",
          fontWeight: 600,
          fontSize: collapsed ? "16px" : "18px",
        }}
      >
        <span style={{ fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif" }}>
          {collapsed ? "EPC" : "EndPoint Central"}
        </span>
      </div>

      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[pathname]}
        openKeys={openKeys}
        onOpenChange={onOpenChange}
        items={items}
        style={{
          borderRight: 0,
          background: "#000",
          overflowY: "auto",
          height: "calc(100vh - 64px)"
        }}
        inlineCollapsed={collapsed}
      />
    </Sider>
  );
};

export default Sidebar;