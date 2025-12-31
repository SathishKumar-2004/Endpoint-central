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
  Button,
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
};

const patchAvailabilityMap = {
  "available": { label: "Available", color: "green" },
  "not available": { label: "Not Available", color: "red" },
};

const exploitStatusMap = {
  "available": { label: "Available", color: "orange" },
  "not available": { label: "Not Available", color: "default" },
};

const rebootMap = {
  "required": { label: "Required", color: "red" },
  "not required": { label: "Not Required", color: "green" },
  "autoreboot": { label: "Auto Reboot", color: "purple" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return "--";
  }
};

const Vulnerabilities = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    severity: "all",
    platform: "all",
    patchAvailability: "all",
    exploitStatus: "all",
    rebootRequired: "all",
  });

  const {collapsed} = useContext(SidebarContext);

  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchData = async (pageNo = 1) => {
    try {
      setLoading(true);
      const params = {
        page: pageNo,
        vulnerabilityname: filters.vulnerabilityName || undefined,
        severity: filters.severity === "all" ? undefined : filters.severity,
        os_platform: filters.platform === "all" ? undefined : filters.platform,
        patch_availability: filters.patchAvailability === "all" ? undefined : filters.patchAvailability,
        exploit_status: filters.exploitStatus === "all" ? undefined : filters.exploitStatus,
        reboot_required: filters.rebootRequired === "all" ? undefined : filters.rebootRequired,
      };

      const res = await axios.get(`${baseUrl}/threats/vulnerabilities`, { params });

      setData(res.data?.message_response?.vulnerabilities || []);
      setTotal(Number(res.data?.metadata?.totalRecords || 0));
      setPage(Number(res.data?.metadata?.page || pageNo));
    } catch (e) {
      console.error("Fetch vulnerabilities error:", e);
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
      title: "Vulnerability ID",
      dataIndex: "vulnerabilityid",
      key: "vulnerabilityid",
      width: 120,
      render: (text) => <span className="font-mono text-sm">{text || "--"}</span>,
    },
    {
      title: "Name",
      dataIndex: "vulnerabilityname",
      key: "name",
      width: 300,
      render: (text) => (
        <div className="text-sm font-medium line-clamp-2" title={text}>
          {text || "--"}
        </div>
      ),
    },
    {
      title: "CVE IDs",
      dataIndex: "cveids",
      key: "cveids",
      width: 180,
      render: (text) => <span className="text-xs">{text || "--"}</span>,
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
      title: "CVSS 3.0",
      dataIndex: "cvss_3_score",
      key: "cvss_3",
      width: 90,
      render: (value) => value === "--" ? "--" : Number(value).toFixed(1),
    },
    {
      title: "Patch Availability",
      dataIndex: "patch_availability",
      key: "patch_availability",
      width: 130,
      render: (value) => {
        const info = patchAvailabilityMap[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>{value}</Tag>;
      },
    },
    {
      title: "Exploit Status",
      dataIndex: "exploit_status",
      key: "exploit_status",
      width: 120,
      render: (value) => {
        const info = exploitStatusMap[value];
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
      title: "Patch ID",
      dataIndex: "patchid",
      key: "patchid",
      width: 90,
      render: (text) => text === "--" ? "--" : text,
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
      title: "Published",
      dataIndex: "publishedtime",
      key: "published",
      width: 150,
      render: formatTime,
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">Threats</Title>
        <Text type="secondary">
          All applicable vulnerabilities across managed systems
        </Text>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        <Row gutter={[16, 16]} className="mb-4">

          <Col xs={24} md={5}>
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
            </Select>
          </Col>
          <Col xs={24} md={5}>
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
          <Col xs={24} md={5}>
            <Text className="block text-xs text-slate-500 mb-1">Patch Availability</Text>
            <Select
              value={filters.patchAvailability}
              onChange={(value) => setFilters(prev => ({ ...prev, patchAvailability: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="available">Available</Option>
              <Option value="not available">Not Available</Option>
            </Select>
          </Col>
          <Col xs={24} md={5}>
            <Text className="block text-xs text-slate-500 mb-1">Exploit</Text>
            <Select
              value={filters.exploitStatus}
              onChange={(value) => setFilters(prev => ({ ...prev, exploitStatus: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="available">Available</Option>
              <Option value="not available">Not Available</Option>
            </Select>
          </Col>
          <Col xs={24} md={4}>
            <Text className="block text-xs text-slate-500 mb-1">Reboot</Text>
            <Select
              value={filters.rebootRequired}
              onChange={(value) => setFilters(prev => ({ ...prev, rebootRequired: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="required">Required</Option>
              <Option value="not required">Not Required</Option>
              <Option value="autoreboot">Auto Reboot</Option>
            </Select>
          </Col>
        </Row>

        <div className="w-full overflow-x-auto">
          <Table
            rowKey="vulnerabilityid"
            loading={loading}
            columns={columns}
            dataSource={data}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: (total) => `Total ${total.toLocaleString()} vulnerabilities`,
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

export default Vulnerabilities;