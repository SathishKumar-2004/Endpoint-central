import React, { useContext, useMemo, useState } from "react";
import {
  Card,
  Table,
  Tag,
  Typography,
  Row,
  Col,
  Select,
  Input,
} from "antd";
import { useNavigate } from "react-router-dom";
import SomContext from "../../context/SomContext";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;

const installationStatusMap = {
  21: { label: "Yet to install", color: "default" },
  22: { label: "Installed", color: "green" },
  23: { label: "Uninstalled", color: "volcano" },
  24: { label: "Yet to uninstall", color: "orange" },
  29: { label: "Install failed", color: "red" },
};

const liveStatusMap = {
  1: { label: "Live", color: "green" },
  2: { label: "Down", color: "red" },
  3: { label: "Unknown", color: "default" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(ms).toLocaleString();
  } catch {
    return "--";
  }
};

const InventoryComputers = () => {
  const { somComputers, loading } = useContext(SomContext);
  const {collapsed} = useContext(SidebarContext);
  const navigate = useNavigate();

  const [osFilter, setOsFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [liveFilter, setLiveFilter] = useState("all");
  const [search, setSearch] = useState("");

  const computers = somComputers?.message_response?.computers || [];

  const osOptions = useMemo(() => {
    const set = new Set();
    computers.forEach((c) => {
      if (c.os_platform_name) set.add(c.os_platform_name);
    });
    return Array.from(set);
  }, [computers]);

  const branchOptions = useMemo(() => {
    const set = new Set();
    computers.forEach((c) => {
      if (c.branch_office_name) set.add(c.branch_office_name);
    });
    return Array.from(set);
  }, [computers]);

  const filteredData = useMemo(() => {
    const s = search.trim().toLowerCase();
    return computers.filter((c) => {
      const matchesOs =
        osFilter === "all" || c.os_platform_name === osFilter;
      const matchesBranch =
        branchFilter === "all" || c.branch_office_name === branchFilter;
      const matchesLive =
        liveFilter === "all" ||
        String(c.computer_live_status) === String(liveFilter);

      const matchesSearch =
        !s ||
        c.resource_name?.toLowerCase().includes(s) ||
        c["managedcomputer.friendly_name"]?.toLowerCase().includes(s) ||
        c.fqdn_name?.toLowerCase().includes(s) ||
        c.domain_netbios_name?.toLowerCase().includes(s);

      return matchesOs && matchesBranch && matchesLive && matchesSearch;
    });
  }, [computers, osFilter, branchFilter, liveFilter, search]);

  const columns = [
    {
      title: "Computer",
      dataIndex: "resource_name",
      key: "name",
      fixed: "left",
      width: 220,
      render: (text, record) => (
        <a
          onClick={() =>
            navigate(`/inventory/computers/${record.resource_id}`)
          }
        >
          <div className="font-medium text-sm text-blue-600">
            {record["managedcomputer.friendly_name"] || text}
          </div>
          <div className="text-xs text-slate-500">
            {record.fqdn_name || "--"}
          </div>
        </a>
      ),
    },
    {
      title: "Domain / Workgroup",
      dataIndex: "domain_netbios_name",
      key: "domain",
      width: 140,
      render: (text) => text || "--",
    },
    {
      title: "Logged‑on Users",
      dataIndex: "agent_logged_on_users",
      key: "users",
      width: 140,
      render: (text) => text || "--",
    },
    {
      title: "Service Pack / Edition",
      dataIndex: "service_pack",
      key: "sp",
      width: 200,
      render: (text) => (
        <span className="text-xs text-slate-700">{text || "--"}</span>
      ),
    },
    {
      title: "OS",
      dataIndex: "os_name",
      key: "os",
      width: 220,
      render: (text, record) => (
        <div>
          <div className="text-sm">{text}</div>
          <div className="text-xs text-slate-500">
            {record.os_platform_name} {record.os_version}
          </div>
        </div>
      ),
    },
    {
      title: "OS License Status",
      key: "osLicense",
      width: 140,
      render: () => (
        <Tag color="default">Not available</Tag>
      ),
    },
    {
      title: "Last Successful Scan",
      dataIndex: "last_sync_time",
      key: "lastScan",
      width: 170,
      render: (value) => (
        <span className="text-xs text-slate-700">
          {formatTime(value)}
        </span>
      ),
    },
    {
      title: "Installation",
      dataIndex: "installation_status",
      key: "installation",
      width: 130,
      render: (value, record) => {
        const info = installationStatusMap[value] || {
          label: record.status_label || "Unknown",
          color: "default",
        };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Live Status",
      dataIndex: "computer_live_status",
      key: "live",
      width: 110,
      render: (value) => {
        const info = liveStatusMap[value] || liveStatusMap[3];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Branch",
      dataIndex: "branch_office_name",
      key: "branch",
      width: 130,
    },
    {
      title: "IP / MAC",
      key: "network",
      width: 170,
      render: (_, record) => (
        <div className="text-xs">
          <div>IP: {record.ip_address || "--"}</div>
          <div>MAC: {record.mac_address || "--"}</div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">
          Inventory – Computers
        </Title>
        <Text type="secondary">
          Inventory‑oriented view of computers with OS, scan and asset details
        </Text>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        {}
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              OS Platform
            </Text>
            <Select
              value={osFilter}
              onChange={setOsFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              {osOptions.map((os) => (
                <Option key={os} value={os}>
                  {os}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Branch Office
            </Text>
            <Select
              value={branchFilter}
              onChange={setBranchFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              {branchOptions.map((b) => (
                <Option key={b} value={b}>
                  {b}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Live Status
            </Text>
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
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Search (name / FQDN / domain)
            </Text>
            <Input
              size="small"
              placeholder="Type to search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Col>
        </Row>

          <Table
            rowKey="resource_id"
            loading={loading}
            columns={columns}
            dataSource={filteredData}
            pagination={{ pageSize: 25 }}
            size="small"
            scroll={{ x: "max-content" }}
          />

      </Card>
    </div>
  );
};

export default InventoryComputers;