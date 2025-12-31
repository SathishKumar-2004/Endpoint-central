import React, { useContext, useEffect, useState } from "react";
import {
  Card,
  Typography,
  Row,
  Col,
  Select,
  Table,
  Tag,
  Spin,
} from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;

const healthStatusMap = {
  0: { label: "Unknown", color: "default" },
  1: { label: "Healthy", color: "green" },
  2: { label: "Vulnerable", color: "orange" },
  3: { label: "Highly Vulnerable", color: "red" },
};

const scanStatusMap = {
  226: { label: "Failed", color: "red" },
  227: { label: "In Progress", color: "blue" },
  228: { label: "Success", color: "green" },
  229: { label: "Not Scanned", color: "default" },
};

const liveStatusMap = {
  1: { label: "Live", color: "green" },
  2: { label: "Down", color: "red" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(ms).toLocaleString();
  } catch {
    return "--";
  }
};

const PatchSystems = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {collapsed} = useContext(SidebarContext);
  const [page, setPage] = useState(1);
  const [domainFilterData, setDomainFilterData] = useState([]);
  const [branchFilterData, setBranchFilterData] = useState([]);
  const [domainFilter, setDomainFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [healthFilter, setHealthFilter] = useState("all");

  const navigate = useNavigate();

  const fetchSystems = async (pageNo = page) => {
    try {
      setLoading(true);
      setError(null);
      const baseUrl = import.meta.env.VITE_BACKEND_URL;

      const res = await axios.get(`${baseUrl}/patch/allsystems`, {
        params: {
          page: pageNo,
          domainfilter: domainFilter === "all" ? undefined : domainFilter,
          branchofficefilter: branchFilter === "all" ? undefined : branchFilter,
          platformfilter: platformFilter === "all" ? undefined : platformFilter,
          healthfilter: healthFilter === "all" ? undefined : healthFilter,
        },
      });

      const serverFilterRes = await axios.get(`${baseUrl}/props/serverproperties`);

      const msg = res.data?.message_response;
      const serverFilter = serverFilterRes.data?.message_response?.serverproperties;

      setData(msg?.allsystems || []);
      setTotal(msg?.total || 0);
      setPage(msg?.page || pageNo);
      setBranchFilterData(serverFilter.branch_offices);
      setDomainFilterData(serverFilter.domains);
    } catch (e) {
      console.error(e);
      setError(e);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchSystems(1);
  }, []);
  useEffect(() => {
    fetchSystems(1);
  }, [domainFilter, branchFilter, platformFilter, healthFilter]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchSystems(current);
  };

  const systemColumns = [
    {
      title: "Computer",
      dataIndex: "resource_name",
      key: "name",
      width: 200,
      render: (text, record) => (

        <a
          onClick={() => navigate(`/patches/systems/${record.resource_id}`)}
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
      title: "Domain / Branch",
      key: "domain",
      width: 150,
      render: (_, record) => (
        <div className="text-xs">
          <div>{record.domain_netbios_name || "--"}</div>
          <div className="text-slate-500">
            {record.branch_office_name || "--"}
          </div>
        </div>
      ),
    },
    {
      title: "OS",
      dataIndex: "os_name",
      key: "os",
      width: 180,
      render: (text, record) => (
        <div>
          <div className="text-sm">{text}</div>
          <div className="text-xs text-slate-500">
            {record.os_platform_name} • {record.service_pack || "--"}
          </div>
        </div>
      ),
    },
    {
      title: "Health Status",
      dataIndex: "resource_health_status",
      key: "health",
      width: 140,
      render: (value) => {
        const info = healthStatusMap[value];
        return info ? (
          <Tag color={info.color}>{info.label}</Tag>
        ) : (
          <Tag>--</Tag>
        );
      },
    },
    {
      title: "Scan Status",
      dataIndex: "scan_status",
      key: "scan_status",
      width: 120,
      render: (value) => {
        const info = scanStatusMap[value];
        return info ? (
          <Tag color={info.color}>{info.label}</Tag>
        ) : (
          <Tag>--</Tag>
        );
      },
    },
    {
      title: "Live Status",
      dataIndex: "computer_live_status",
      key: "live",
      width: 100,
      render: (value) => {
        const info = liveStatusMap[value];
        return info ? (
          <Tag color={info.color}>{info.label}</Tag>
        ) : (
          <Tag>--</Tag>
        );
      },
    },
    {
      title: "Patch Counts",
      key: "patch_counts",
      width: 160,
      render: (_, record) => (
        <div className="text-xs space-y-1">
          <div>MS: {record.total_ms_patches} ({record.missing_ms_patches} missing)</div>
          <div>TP: {record.total_tp_patches} ({record.missing_tp_patches} missing)</div>
          <div>Critical: {record.critical_patch_count}</div>
          <div>Important: {record.important_patch_count}</div>
        </div>
      ),
    },
    {
      title: "Last Scan",
      dataIndex: "last_successful_scan",
      key: "last_scan",
      width: 160,
      render: formatTime,
    },
    {
      title: "IP / MAC",
      key: "network",
      width: 150,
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
        <Title level={3} className="!mb-0">Patch Systems</Title>
        <Text type="secondary">
          All systems with patch health status, scan results, and missing patch counts
        </Text>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        {}
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={5}>
            <Text className="block text-xs text-slate-500 mb-1">Domain</Text>
            <Select
              value={domainFilter}
              onChange={setDomainFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              {domainFilterData.map((val) => (
                <Option key={val} value={val}>{val}</Option>
              ))}
            </Select>
          </Col>

          <Col xs={24} md={5}>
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
              {branchFilterData.map((val) => (
                <Option key={val} value={val}>{val}</Option>
              ))}
            </Select>
          </Col>

          <Col xs={24} md={4}>
            <Text className="block text-xs text-slate-500 mb-1">Platform</Text>
            <Select
              value={platformFilter}
              onChange={setPlatformFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="Windows">Windows</Option>
              <Option value="Mac">Mac</Option>
              <Option value="Linux">Linux</Option>
            </Select>
          </Col>

          <Col xs={24} md={5}>
            <Text className="block text-xs text-slate-500 mb-1">Health Status</Text>
            <Select
              value={healthFilter}
              onChange={setHealthFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="0">Unknown</Option>
              <Option value="1">Healthy</Option>
              <Option value="2">Vulnerable</Option>
              <Option value="3">Highly Vulnerable</Option>
            </Select>
          </Col>
        </Row>

        {}
        <div className="w-full overflow-x-auto">
          <Table
            rowKey="resource_id"
            loading={loading}
            columns={systemColumns}
            dataSource={data}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: (total) => `Total ${total} items`,
              total,
              showSizeChanger: false,
            }}
            size="small"
            scroll={{ x: 1400 }}
            onChange={handleTableChange}
          />
        </div>

        {error && (
          <Text type="secondary">
            Failed to load patch systems. Check backend logs.
          </Text>
        )}
      </Card>
    </div>
  );
};

export default PatchSystems;