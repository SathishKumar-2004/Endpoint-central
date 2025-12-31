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
  Collapse,
  Descriptions,
} from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;
const { Panel } = Collapse;

const severityMap = {
  "Low": { color: "blue" },
  "Moderate": { color: "orange" },
  "Important": { color: "volcano" },
  "Critical": { color: "red" },
};

const statusMap = {
  "open": { label: "Open", color: "red" },
  "fixed": { label: "Fixed", color: "green" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return "--";
  }
};

const VulnerableSystems = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    vulnerabilityName: "",
    severity: "all",
    vulnerabilityStatus: "all",
  });
  const [expandedRowKey, setExpandedRowKey] = useState(null);

  const {collapsed} = useContext(SidebarContext);

  const navigate = useNavigate();
  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchData = async (pageNo = 1) => {
    try {
      setLoading(true);
      const params = {
        page: pageNo,
        vulnerabilityname: filters.vulnerabilityName || undefined,
        severity: filters.severity === "all" ? undefined : filters.severity,
        vulnerability_status: filters.vulnerabilityStatus === "all" ? undefined : filters.vulnerabilityStatus,
      };

      const res = await axios.get(`${baseUrl}/threats/vulnerablesystems`, { params });

      setData(res.data?.message_response?.systemreport || []);
      setTotal(Number(res.data?.metadata?.totalRecords || 0));
      setPage(Number(res.data?.metadata?.page || pageNo));
    } catch (e) {
      console.error("Fetch vulnerable systems error:", e);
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
      title: "Computer",
      key: "computer",
      width: 250,
      render: (_, record) => (
        <a
          onClick={() => navigate(`/inventory/computers/${record.resource_id}`)}
          className="font-medium text-sm hover:text-blue-600"
        >
          <div>{record.resource_name}</div>
          <div className="text-xs text-slate-500">{record.fqdn_name || "--"}</div>
          <div className="text-xs text-slate-500">{record.ip_address}</div>
        </a>
      ),
    },
    {
      title: "Total Vulnerabilities",
      key: "total_vulns",
      width: 140,
      render: (_, record) => (
        <div className="space-y-1">
          <div className="font-medium">
            {record.vulnerabilities?.length || 0}
          </div>
          <div className="text-xs text-slate-500">
            Critical: {record.vulnerabilities?.filter(v => v.severity === "Critical").length || 0}
          </div>
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 100,
      render: (_, record) => {
        const openVulns = record.vulnerabilities?.filter(v => v.vulnerability_status === "open") || [];
        const color = openVulns.length > 0 ? "red" : "green";
        return (
          <Tag color={color}>
            {openVulns.length > 0 ? `${openVulns.length} Open` : "Fixed"}
          </Tag>
        );
      },
    },
    {
      title: "Last Updated",
      key: "updated",
      width: 140,
      render: (_, record) => {
        const latest = record.vulnerabilities?.reduce((max, v) =>
          Number(v.updatedtime) > max ? Number(v.updatedtime) : max, 0
        );
        return <span className="text-xs">{formatTime(latest)}</span>;
      },
    },
  ];

  const expandedRowRender = (record) => {
    const vulns = record.vulnerabilities || [];

    return (
      <Collapse ghost size="small" className="mt-2">
        {vulns.map((vuln, index) => (
          <Panel
            header={
              <div className="flex items-center gap-3 w-full">
                <Tag color={severityMap[vuln.severity]?.color || "default"}>
                  {vuln.severity}
                </Tag>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate" title={vuln.vulnerabilityname}>
                    {vuln.vulnerabilityname}
                  </div>
                  <div className="text-xs text-slate-500 truncate" title={vuln.cveids}>
                    {vuln.cveids}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">{vuln.cvss_3_score || vuln.cvss_2_score || "--"}</div>
                  <div className="text-xs">
                    {vuln.patch !== "--" ? "Patch available" : "No patch"}
                  </div>
                </div>
              </div>
            }
            key={vuln.vulnerabilityid}
          >
            <Descriptions size="small" column={2} className="p-2">
              <Descriptions.Item label="ID">{vuln.vulnerabilityid}</Descriptions.Item>
              <Descriptions.Item label="CVE">{vuln.cveids}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusMap[vuln.vulnerability_status]?.color || "default"}>
                  {statusMap[vuln.vulnerability_status]?.label || vuln.vulnerability_status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Version">{vuln.version}</Descriptions.Item>
              <Descriptions.Item label="Patch">{vuln.patch === "--" ? "None" : vuln.patch}</Descriptions.Item>
              <Descriptions.Item label="Reference">
                <a href={vuln.reference_links} target="_blank" rel="noopener noreferrer">
                  View
                </a>
              </Descriptions.Item>
            </Descriptions>
          </Panel>
        ))}
      </Collapse>
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">Vulnerable Systems</Title>
        <Text type="secondary">
          Systems with detected vulnerabilities and detailed remediation information
        </Text>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Vulnerability Name</Text>
            <Input
              value={filters.vulnerabilityName}
              onChange={(e) => setFilters(prev => ({ ...prev, vulnerabilityName: e.target.value }))}
              size="small"
              placeholder="Search vulnerabilities"
              allowClear
            />
          </Col>
          <Col xs={24} md={8}>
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
          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Status</Text>
            <Select
              value={filters.vulnerabilityStatus}
              onChange={(value) => setFilters(prev => ({ ...prev, vulnerabilityStatus: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="open">Open</Option>
              <Option value="fixed">Fixed</Option>
            </Select>
          </Col>
        </Row>

        <div className="w-full overflow-x-auto">
          <Table
            rowKey="resource_id"
            loading={loading}
            columns={columns}
            dataSource={data}
            expandable={{
              expandedRowRender,
              rowExpandable: (record) => (record.vulnerabilities?.length || 0) > 0,
            }}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: (total) => `Total ${total.toLocaleString()} systems`,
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

export default VulnerableSystems;