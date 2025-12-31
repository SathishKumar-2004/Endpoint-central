import React, { useContext, useEffect, useState } from "react";
import {
  Card,
  Typography,
  Row,
  Col,
  Select,
  Table,
  Tag,
  Input,
  Spin,
  Space,
} from "antd";
import axios from "axios";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;

const severityMap = {
  "Low": { color: "blue" },
  "Moderate": { color: "orange" },
  "Important": { color: "volcano" },
  "Critical": { color: "red" },
  "Info": { color: "cyan" },
};

const fixAvailabilityMap = {
  "available": { label: "Available", color: "green" },
  "not available": { label: "Not Available", color: "red" },
};

const rebootMap = {
  "required": { label: "Required", color: "red" },
  "not required": { label: "Not Required", color: "green" },
};

const Misconfigurations = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    misconfigName: "",
    severity: "all",
    platform: "all",
    fixAvailability: "all",
    category: "all",
  });

  const {collapsed} = useContext(SidebarContext);

  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchData = async (pageNo = 1) => {
    try {
      setLoading(true);
      const params = {
        page: pageNo,
        misconfig_name: filters.misconfigName || undefined,
        severity: filters.severity === "all" ? undefined : filters.severity,
        os_platform: filters.platform === "all" ? undefined : filters.platform,
        fix_availability: filters.fixAvailability === "all" ? undefined : filters.fixAvailability,
        category: filters.category === "all" ? undefined : filters.category,
      };

      const res = await axios.get(`${baseUrl}/threats/misconfigurations`, { params });

      setData(res.data?.message_response?.systemmisconfigurations || []);
      setTotal(Number(res.data?.metadata?.totalRecords || 0));
      setPage(Number(res.data?.metadata?.page || pageNo));
    } catch (e) {
      console.error("Fetch misconfigurations error:", e);
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(1);
  }, []);

  useEffect(() => {
    setPage(1);
    fetchData(1);
  }, [filters]);

  const handleTableChange = (pagination) => {
    setPage(pagination.current);
    fetchData(pagination.current);
  };

  const columns = [
    {
      title: "Misconfig ID",
      dataIndex: "misconfigid",
      key: "misconfigid",
      width: 100,
      render: (text) => <span className="font-mono text-sm">{text || "--"}</span>,
    },
    {
      title: "Name",
      dataIndex: "misconfig_name",
      key: "name",
      width: 280,
      render: (text) => (
        <div className="text-sm font-medium line-clamp-2" title={text}>
          {text || "--"}
        </div>
      ),
    },
    {
      title: "Severity",
      dataIndex: "severity",
      key: "severity",
      width: 110,
      render: (value) => {
        const info = severityMap[value];
        return info ? <Tag color={info.color}>{value}</Tag> : <Tag>{value}</Tag>;
      },
    },
    {
      title: "Platform",
      dataIndex: "os_platform",
      key: "platform",
      width: 100,
      render: (text) => text ? <Tag color="blue">{text}</Tag> : "--",
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      width: 140,
      render: (text) => <span className="text-sm">{text || "--"}</span>,
    },
    {
      title: "Fix Availability",
      dataIndex: "fix_availability",
      key: "fix_availability",
      width: 130,
      render: (value) => {
        const info = fixAvailabilityMap[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>{value}</Tag>;
      },
    },
    {
      title: "Reboot",
      dataIndex: "reboot_required",
      key: "reboot",
      width: 110,
      render: (value) => {
        const info = rebootMap[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>{value}</Tag>;
      },
    },
    {
      title: "Affected Systems",
      dataIndex: "affected_systems",
      key: "affected_systems",
      width: 110,
      render: (value) => <span className="font-medium">{value || 0}</span>,
    },
    {
      title: "Solution",
      dataIndex: "solution",
      key: "solution",
      width: 120,
      render: (text) => (
        <span className="text-xs" title={text}>
          {text === "no fix available" ? "No Fix" : text}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">System Misconfigurations</Title>
        <Text type="secondary">
          Detected security misconfigurations across managed systems
        </Text>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">Misconfig Name</Text>
            <Input
              value={filters.misconfigName}
              onChange={(e) => setFilters(prev => ({ ...prev, misconfigName: e.target.value }))}
              size="small"
              placeholder="Search misconfigurations"
              allowClear
            />
          </Col>
          <Col xs={24} md={4}>
            <Text className="block text-xs text-slate-500 mb-1">Severity</Text>
            <Select
              value={filters.severity}
              onChange={(value) => setFilters(prev => ({ ...prev, severity: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="Low">Low</Option>
              <Option value="Moderate">Moderate</Option>
              <Option value="Important">Important</Option>
              <Option value="Critical">Critical</Option>
              <Option value="Info">Info</Option>
            </Select>
          </Col>
          <Col xs={24} md={4}>
            <Text className="block text-xs text-slate-500 mb-1">Platform</Text>
            <Select
              value={filters.platform}
              onChange={(value) => setFilters(prev => ({ ...prev, platform: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="Windows">Windows</Option>
              <Option value="Linux">Linux</Option>
              <Option value="Mac">Mac</Option>
            </Select>
          </Col>
          <Col xs={24} md={4}>
            <Text className="block text-xs text-slate-500 mb-1">Fix Availability</Text>
            <Select
              value={filters.fixAvailability}
              onChange={(value) => setFilters(prev => ({ ...prev, fixAvailability: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="available">Available</Option>
              <Option value="not available">Not Available</Option>
            </Select>
          </Col>
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">Category</Text>
            <Select
              value={filters.category}
              onChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
              size="small"
              style={{ width: "100%" }}
              allowClear
            >
              <Option value="all">All Categories</Option>
              <Option value="Antivirus Protection">Antivirus Protection</Option>
              <Option value="BitLocker Encryption">BitLocker Encryption</Option>
              <Option value="Share Permission Management">Share Permission</Option>
              <Option value="Logon Security">Logon Security</Option>
              <Option value="Password Policy">Password Policy</Option>
              <Option value="Account Privilege Management">Account Privilege</Option>
              <Option value="Legacy Protocols">Legacy Protocols</Option>
              <Option value="OS Security Hardening">OS Security</Option>
              <Option value="Windows Firewall">Windows Firewall</Option>
              <Option value="Chrome Security Hardening">Chrome Security</Option>
              <Option value="User Account Control">User Account Control</Option>
            </Select>
          </Col>
        </Row>

        <div className="w-full overflow-x-auto">
          <Table
            rowKey="misconfigid"
            loading={loading}
            columns={columns}
            dataSource={data}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: (total) => `Total ${total.toLocaleString()} misconfigurations`,
              total,
              showSizeChanger: false,
            }}
            size="small"
            scroll={{ x: 'max-content' }}
            onChange={handleTableChange}
          />
        </div>
      </Card>
    </div>
  );
};

export default Misconfigurations;