import React, { useContext, useEffect, useState } from "react";
import {
  Card,
  Typography,
  Row,
  Col,
  Select,
  Table,
  Tag,
  Flex,
  Button,
  message,
  Space,
} from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;

const scanStatusMap = {
  226: { label: "Failed", color: "red" },
  227: { label: "In Progress", color: "blue" },
  228: { label: "Success", color: "green" },
  229: { label: "Not Scanned", color: "default" },
};

const healthStatusMap = {
  0: { label: "Unknown", color: "default" },
  1: { label: "Healthy", color: "green" },
  2: { label: "Vulnerable", color: "orange" },
  3: { label: "Highly Vulnerable", color: "red" },
};

const liveStatusMap = {
  1: { label: "Live", color: "green" },
  2: { label: "Down", color: "red" },
};

const agentStatusMap = {
  21: { label: "Not Installed", color: "red" },
  22: { label: "Installed", color: "green" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return "--";
  }
};

const PatchScan = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [messageApi, contextHolder] = message.useMessage();
  const [page, setPage] = useState(1);

  const {collapsed} = useContext(SidebarContext);

  const [domainFilterData, setDomainFilterData] = useState([]);
  const [branchFilterData, setBranchFilterData] = useState([]);

  const [domainFilter, setDomainFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [customGroupFilter, setCustomGroupFilter] = useState("all");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [healthFilter, setHealthFilter] = useState("all");
  const [liveFilter, setLiveFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");

  const navigate = useNavigate();
  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchScans = async (pageNo = page) => {
    try {
      setLoading(true);
      setError(null);

      const res = await axios.get(`${baseUrl}/patch/scandetails`, {
        params: {
          page: pageNo,
          domainfilter: domainFilter === "all" ? undefined : domainFilter,
          branchofficefilter: branchFilter === "all" ? undefined : branchFilter,
          customgroupfilter: customGroupFilter === "all" ? undefined : customGroupFilter,
          platformfilter: platformFilter === "all" ? undefined : platformFilter,
          healthfilter: healthFilter === "all" ? undefined : healthFilter,
          livestatusfilter: liveFilter === "all" ? undefined : liveFilter,
          agentinstallationstatusfilter: agentFilter === "all" ? undefined : agentFilter,
        },
      });

      const serverFilterRes = await axios.get(`${baseUrl}/props/serverproperties`);
      const msg = res.data?.message_response;
      let rows = msg?.scandetails || [];
      const serverFilter = serverFilterRes.data?.message_response?.serverproperties;

      setBranchFilterData(serverFilter?.branch_offices || []);
      setDomainFilterData(serverFilter?.domains || []);

      setData(rows);
      setTotal(msg?.total || 0);
      setPage(msg?.page || pageNo);
    } catch (e) {
      console.error(e);
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans(1);
  }, []);

  useEffect(() => {
    fetchScans(1);
  }, [domainFilter, branchFilter, customGroupFilter, platformFilter, healthFilter, liveFilter, agentFilter]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchScans(current);
  };

  const onSelectChange = (newSelectedKeys) => {
    setSelectedRowKeys(newSelectedKeys);
  };

  const hasSelected = selectedRowKeys.length > 0;

  const scanHandler = async () => {
    try {
      setLoading(true);
      setError(null);
      const selectedResources = {
        resourceids: selectedRowKeys,
      };
      const response = await axios.post(`${baseUrl}/patch/scan`, selectedResources);

      if (response.data?.status === "success") {
        const status = response.data?.message_response?.computers?.status;
        messageApi.open({
          type: 'success',
          content: status,
        });
      } else {
        const error = response.data?.error_description;
        messageApi.open({
          type: 'error',
          content: error,
        });
      }
    } catch (e) {
      console.error(e);
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  const allScanHandler = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.post(`${baseUrl}/patch/scanall`);

      if (response.data?.status === "success") {
        const status = response.data?.message_response?.computers?.status;
        messageApi.open({
          type: 'success',
          content: status,
        });
      } else {
        const error = response.data?.error_description;
        messageApi.open({
          type: 'error',
          content: error,
        });
      }
    } catch (e) {
      console.error(e);
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: "Computer",
      dataIndex: "resource_name",
      key: "name",
       fixed: "left",
      render: (text, record) => (
        <a onClick={() => navigate(`/inventory/computers/${record.resource_id}`)}>
          <div className="font-medium text-sm">
            {record["managedcomputer.friendly_name"] || text}
          </div>
          <div className="text-xs text-slate-500">
            {record.ip_address || "--"}
          </div>
        </a>
      ),
    },
    {
      title: "Domain / Branch",
      key: "domain",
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
      render: (text, record) => (
        <div className="text-xs">
          <div>{text}</div>
          <div className="text-slate-500">
            {record.service_pack || "--"}
          </div>
        </div>
      ),
    },
    {
      title: "Scan Status",
      dataIndex: "scan_status",
      key: "scan_status",
      render: (value) => {
        const info = scanStatusMap[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
      },
    },
    {
      title: "Health",
      dataIndex: "resource_health_status",
      key: "health",
      render: (value) => {
        const info = healthStatusMap[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
      },
    },
    {
      title: "Live Status",
      dataIndex: "computer_live_status",
      key: "live",
      render: (value) => {
        const info = liveStatusMap[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
      },
    },
    {
      title: "Agent Status",
      dataIndex: "installation_status",
      key: "agent",
      render: (value) => {
        const info = agentStatusMap[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
      },
    },
    {
      title: "Last Successful Scan",
      dataIndex: "last_successful_scan",
      key: "last_scan",
      render: (value) => (
        <span className="text-xs text-slate-700">{formatTime(value)}</span>
      ),
    },
    {
      title: "Agent Version",
      dataIndex: "agent_version",
      key: "agent_version",
      render: (text) => text || "--",
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">
          Patch – Scan Computers
        </Title>
        <Text type="secondary">
          All managed computers with patch scan status, health status and agent details
        </Text>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={6}>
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

          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">Branch Office</Text>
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

          <Col xs={24} md={6}>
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

          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">Health</Text>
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

        <Flex gap="middle" vertical>
          <Flex justify="right" align="center" gap="middle">
            {contextHolder}
            <Space>
              {hasSelected ? `Selected ${selectedRowKeys.length} devices` : null}
              <Button
                onClick={scanHandler}
                disabled={!hasSelected}
                loading={loading}
                size="small"
              >
                Scan
              </Button>
              <Button
                loading={loading}
                onClick={allScanHandler}
                size="small"
              >
                Scan all
              </Button>
            </Space>
          </Flex>
          <Table
            rowSelection={{
              selectedRowKeys,
              onChange: onSelectChange,
            }}
            rowKey="resource_id"
            loading={loading}
            columns={columns}
            dataSource={data}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: (total) => `Total ${total.toLocaleString()} items`,
              total,
              showSizeChanger: false,
            }}
            size="small"
            scroll={{ x: 'max-content' }}
            onChange={handleTableChange}
          />
          {error && (
            <Text type="secondary">
              Failed to load patch scan details. Check backend logs.
            </Text>
          )}
        </Flex>
      </Card>
    </div>
  );
};

export default PatchScan;