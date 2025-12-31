import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Card, Table, Tag, Row, Col, Select, Input, Typography, Space,
  Button, Modal, message, Tooltip, Spin
} from "antd";
import {
  DownloadOutlined, DeleteOutlined,
  CloseCircleOutlined, ReloadOutlined, ExclamationCircleOutlined
} from "@ant-design/icons";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { SidebarContext } from "../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;

const installationStatusMap = {
  21: { label: "Yet to install", color: "default" },
  22: { label: "Installed", color: "green" },
  23: { label: "Uninstalled", color: "volcano" },
  24: { label: "Yet to uninstall", color: "orange" },
  29: { label: "Install failed", color: "red" }
};

const liveStatusMap = {
  1: { label: "Live", color: "green" },
  2: { label: "Down", color: "red" },
  3: { label: "Unknown", color: "default" }
};

const Som = () => {
  const [computers, setComputers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
   const {collapsed} = useContext(SidebarContext);

  const [osFilter, setOsFilter] = useState("all");
  const [liveFilter, setLiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  const navigate = useNavigate();
  const baseUrl = import.meta.env.VITE_BACKEND_URL;
  const fetchSomComputers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get(`${baseUrl}/som/computers`);
      setComputers(res.data?.message_response?.computers || []);
    } catch (err) {
      console.error("Error fetching SOM computers:", err);
      setError(err);
      message.error("Failed to load SOM computers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSomComputers();
  }, []);

  const osOptions = useMemo(() => {
    const set = new Set();
    computers.forEach(c => {
      if (c.os_platform_name) set.add(c.os_platform_name);
    });
    return Array.from(set);
  }, [computers]);

  const filteredData = useMemo(() => {
    return computers.filter(c => {
      const matchesOs = osFilter === "all" || c.os_platform_name === osFilter;
      const matchesLive =
        liveFilter === "all" ||
        (c.computer_live_status &&
          String(c.computer_live_status) === String(liveFilter));
      const searchText = search.trim().toLowerCase();
      const matchesSearch =
        !searchText ||
        c.resource_name?.toLowerCase().includes(searchText) ||
        c.managedcomputer?.friendly_name?.toLowerCase().includes(searchText) ||
        c.domain_netbios_name?.toLowerCase().includes(searchText);
      return matchesOs && matchesLive && matchesSearch;
    });
  }, [computers, osFilter, liveFilter, search]);
  const handleInstallAgent = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("Please select at least one computer");
      return;
    }

    Modal.confirm({
      title: "Install Agent",
      icon: <ExclamationCircleOutlined />,
      content: `Are you sure you want to install the agent on ${selectedRowKeys.length} computer(s)?`,
      okText: "Install",
      okType: "primary",
      onOk: async () => {
        try {
          setActionLoading(true);
          const res = await axios.post(`${baseUrl}/som/installagent`, {
            resourceids: selectedRowKeys
          });

          console.log(res);

          message.success(
            res.data?.message_response?.computers?.Status ||
            "Agent installation initiated successfully"
          );
          setSelectedRowKeys([]);

          setTimeout(() => fetchSomComputers(), 2000);
        } catch (err) {
          console.error("Error installing agent:", err);
          message.error(err.response?.data?.message || "Failed to install agent");
        } finally {
          setActionLoading(false);
        }
      }
    });
  };
  const handleUninstallAgent = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("Please select at least one computer");
      return;
    }

    Modal.confirm({
      title: "Uninstall Agent",
      icon: <ExclamationCircleOutlined />,
      content: `Are you sure you want to uninstall the agent from ${selectedRowKeys.length} computer(s)?`,
      okText: "Uninstall",
      okType: "danger",
      onOk: async () => {
        try {
          setActionLoading(true);
          const res = await axios.post(`${baseUrl}/som/uninstallagent`, {
            resourceids: selectedRowKeys
          });

          console.log(res);

          message.success(
            res.data?.message_response?.computers?.Status ||
            "Agent uninstallation initiated successfully"
          );
          setSelectedRowKeys([]);

          setTimeout(() => fetchSomComputers(), 2000);
        } catch (err) {
          console.error("Error uninstalling agent:", err);
          message.error(err.response?.data?.message || "Failed to uninstall agent");
        } finally {
          setActionLoading(false);
        }
      }
    });
  };
  const handleRemoveComputer = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning("Please select at least one computer");
      return;
    }

    Modal.confirm({
      title: "Remove Computer",
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          <Text>
            Are you sure you want to remove {selectedRowKeys.length} computer(s)?
          </Text>
          <div className="mt-2">
            <Text type="danger" strong>
              Warning: This action cannot be undone!
            </Text>
          </div>
        </div>
      ),
      okText: "Remove",
      okType: "danger",
      onOk: async () => {
        try {
          setActionLoading(true);
          const res = await axios.post(`${baseUrl}/som/removecomputer`, {
            resourceids: selectedRowKeys
          });

          console.log(res);

          message.success(
            res.data?.message_response?.computers?.Status ||
            "Computer(s) removed successfully"
          );
          setSelectedRowKeys([]);

          setTimeout(() => fetchSomComputers(), 2000);
        } catch (err) {
          console.error("Error removing computer:", err);
          message.error(err.response?.data?.message || "Failed to remove computer");
        } finally {
          setActionLoading(false);
        }
      }
    });
  };

  const columns = [
    {
      title: "Device",
      dataIndex: "resource_name",
      key: "name",
      width: 250,
      render: (text, record) => (
        <a onClick={() => navigate(`/inventory/computers/${record.resource_id}`)}>
          <Space direction="vertical" size={0}>
            <span className="font-medium">{record.managedcomputer?.friendly_name || text}</span>
            <span className="text-xs text-slate-500">{record.fqdn_name || "--"}</span>
          </Space>
        </a>
      )
    },
    {
      title: "OS",
      dataIndex: "os_name",
      key: "os",
      width: 200,
      render: (text, record) => (
        <div>
          <div className="text-sm">{text}</div>
          <div className="text-xs text-slate-500">
            {record.os_platform_name} {record.os_version}
          </div>
        </div>
      )
    },
    {
      title: "Branch Office",
      dataIndex: "branch_office_name",
      key: "branch",
      width: 150,
      render: text => text || "--"
    },
    {
      title: "Install Status",
      dataIndex: "installation_status",
      key: "installStatus",
      width: 140,
      render: (value, record) => {
        const info = installationStatusMap[value] || {
          label: record.status_label || "Unknown",
          color: "default"
        };
        return <Tag color={info.color}>{info.label}</Tag>;
      }
    },
    {
      title: "Live Status",
      dataIndex: "computer_live_status",
      key: "liveStatus",
      width: 100,
      render: value => {
        const info = liveStatusMap[value] || liveStatusMap[3];
        return <Tag color={info.color}>{info.label}</Tag>;
      }
    },
    {
      title: "Agent",
      dataIndex: "agent_version",
      key: "agent",
      width: 200,
      render: (text, record) => (
        <div className="text-xs">
          <div className="font-mono">{text || "--"}</div>
          <div className="text-slate-500">
            Installed on:{" "}
            {record.agent_installed_on > 0
              ? new Date(record.agent_installed_on).toLocaleString()
              : "--"}
          </div>
        </div>
      )
    },
    {
      title: "Network",
      key: "network",
      width: 180,
      render: (_, record) => (
        <div className="text-xs">
          <div>IP: {record.ip_address || "--"}</div>
          <div>MAC: {record.mac_address || "--"}</div>
        </div>
      )
    }
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys) => setSelectedRowKeys(keys),
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spin size="large" tip="Loading SOM computers..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Card>
          <div className="text-center py-8">
            <Text type="danger">Failed to load SOM computers</Text>
            <div className="mt-4">
              <Button type="primary" onClick={fetchSomComputers}>
                Retry
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {}
      <div className="flex items-center justify-between">
        <div>
          <Title level={3} className="!mb-0">
            Scope of Management
          </Title>
          <Text type="secondary">
            Manage patch agent installation and computer inventory • Total: {filteredData.length}
          </Text>
        </div>
        <Tooltip title="Refresh data">
          <Button
            icon={<ReloadOutlined />}
            onClick={fetchSomComputers}
            loading={actionLoading}
          >
            Refresh
          </Button>
        </Tooltip>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        {}
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">OS Platform</Text>
            <Select
              value={osFilter}
              onChange={setOsFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              {osOptions.map(os => (
                <Option key={os} value={os}>
                  {os}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">Live Status</Text>
            <Select
              value={liveFilter}
              onChange={setLiveFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="1">Live</Option>
              <Option value="2">Down</Option>
              <Option value="3">Unknown</Option>
            </Select>
          </Col>
          <Col xs={24} md={12}>
            <Text className="block text-xs text-slate-500 mb-1">Search</Text>
            <Input
              size="small"
              placeholder="Search by device / domain"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </Col>
        </Row>

        {}
        {selectedRowKeys.length > 0 && (
          <div className="mb-4 p-3 ">
            <div className="flex items-center justify-between">
              <Text strong className="text-blue-700">
                {selectedRowKeys.length} computer(s) selected
              </Text>
              <Space>
                <Button
                  icon={<DownloadOutlined />}
                  onClick={handleInstallAgent}
                  loading={actionLoading}
                  type="primary"
                  size="small"
                >
                  Install Agent
                </Button>
                <Button
                  icon={<CloseCircleOutlined />}
                  onClick={handleUninstallAgent}
                  loading={actionLoading}
                  size="small"
                >
                  Uninstall Agent
                </Button>
                <Button
                  icon={<DeleteOutlined />}
                  onClick={handleRemoveComputer}
                  loading={actionLoading}
                  danger
                  size="small"
                >
                  Remove Computer
                </Button>
                <Button
                  size="small"
                  onClick={() => setSelectedRowKeys([])}
                >
                  Clear Selection
                </Button>
              </Space>
            </div>
          </div>
        )}

        {}
        <Table
          size="small"
          rowKey={record => record.resource_id}
          columns={columns}
          dataSource={filteredData}
          rowSelection={rowSelection}
          pagination={{
            pageSize: 25,
            showTotal: (total) => `Total ${total} computers`,
            showSizeChanger: false,

          }}
          scroll={{ x: 1200 }}
          loading={actionLoading}
        />
      </Card>
    </div>
  );
};

export default Som;