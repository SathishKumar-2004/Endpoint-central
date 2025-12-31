import React, { useEffect, useState, useCallback, useContext } from "react";
import {
  Card,
  Typography,
  Row,
  Col,
  Select,
  Table,
  Tag,
  Space,
  Button,
  Input,
  Tooltip,
  Empty,
  message,
} from "antd";
import {
  ReloadOutlined,
  SearchOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  StopOutlined,
} from "@ant-design/icons";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;
const statusMap = {
  3: { label: "In Progress", color: "processing", icon: <ClockCircleOutlined /> },
  2: { label: "Ready to Execute", color: "blue", icon: <ClockCircleOutlined /> },
  1: { label: "Draft", color: "default", icon: <ExclamationCircleOutlined /> },
  4: { label: "Executed", color: "success", icon: <CheckCircleOutlined /> },
  5: { label: "Suspended", color: "warning", icon: <StopOutlined /> },
  6: { label: "Deployed", color: "cyan", icon: <CheckCircleOutlined /> },
  7: { label: "Retry In Progress", color: "processing", icon: <ClockCircleOutlined /> },
  8: { label: "Expired", color: "error", icon: <ExclamationCircleOutlined /> },
};
const configTypeMap = {
  151: { label: "Install Patches", color: "green", type: "Install" },
  153: { label: "Uninstall Patches", color: "red", type: "Uninstall" },
  800: { label: "Install Linux Patches", color: "purple", type: "Install" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0 || ms === "--") return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return "--";
  }
};

const Configurations = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const [filters, setFilters] = useState({
    platformFilter: "all",
    statusFilter: "all",
  });

  const { collapsed } = useContext(SidebarContext);
  const navigate = useNavigate();
  const baseUrl = import.meta.env.VITE_BACKEND_URL;
  const fetchConfigurations = useCallback(
    async (pageNo = 1) => {
      try {
        setLoading(true);
        setError(null);

        const params = {
          page: pageNo,
        };
        if (filters.platformFilter !== "all") {
          params.platformfilter = filters.platformFilter.toLowerCase();
        }
        if (filters.statusFilter !== "all") {
          params.configstatusfilter = filters.statusFilter;
        }

        const res = await axios.get(`${baseUrl}/patch/viewconfig`, { params });
        const msg = res.data?.message_response;

        console.log(msg)

        setData(msg?.viewconfig || []);
        setTotal(msg?.total || 0);
        setPage(msg?.page || pageNo);
      } catch (err) {
        console.error("Error fetching configurations:", err);
        setError(err.message);
        message.error("Failed to load configurations");
      } finally {
        setLoading(false);
      }
    },
    [filters, baseUrl]
  );

  useEffect(() => {
    fetchConfigurations(1);
  }, [fetchConfigurations]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchConfigurations(current);
  };
  const filteredData = data.filter((config) => {
    const searchText = search.toLowerCase().trim();
    if (!searchText) return true;

    return (
      config.collection_name?.toLowerCase().includes(searchText) ||
      config.config_id?.toString().includes(searchText) ||
      config.collection_id?.toString().includes(searchText)
    );
  });

  const columns = [
    {
      title: "Configuration",
      key: "config",
      width: 300,
      fixed: "left",
      render: (_, record) => (
        <div className="space-y-1">
          <div className="font-medium text-sm">{record.collection_name}</div>
          <div className="text-xs text-slate-500">
            Config ID: {record.config_id} • Collection ID: {record.collection_id}
          </div>
          <div>
            <Tag color="blue" className="text-xs">
              {record.os_platform_name}
            </Tag>
            {configTypeMap[record.config_id] && (
              <Tag color={configTypeMap[record.config_id].color} className="text-xs">
                {configTypeMap[record.config_id].type}
              </Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status_id",
      key: "status",
      width: 180,
      render: (statusId, record) => {
        const status = statusMap[statusId] || {
          label: record.status_label || "Unknown",
          color: "default",
          icon: <ExclamationCircleOutlined />,
        };
        return (
          <Space>
            <Tag color={status.color} icon={status.icon}>
              {status.label}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: "Targets",
      key: "targets",
      width: 200,
      render: (_, record) => (
        <div className="text-xs space-y-1">
          <div>
            <Text strong>Total:</Text> {record.total_target_count || 0}
          </div>
          <div className="flex gap-3">
            <span>
              <Text type="success">✔️ {record.success_count || 0}</Text>
            </span>
            <span>
              <Text type="warning">⏳ {record.yet_to_apply_count || 0}</Text>
            </span>
            <span>
              <Text type="danger">❌ {record.failed_count || 0}</Text>
            </span>
          </div>
        </div>
      ),
    },
    {
      title: "Status Description",
      dataIndex: "status_count_desc",
      key: "status_desc",
      width: 250,
      render: (text) => (
        <Text type="secondary" className="text-xs">
          {text || "--"}
        </Text>
      ),
    },
    {
      title: "Created",
      key: "created",
      width: 180,
      render: (_, record) => (
        <div className="text-xs space-y-1">
          <div>{formatTime(record.collection_creation_time)}</div>
          <div className="text-slate-500">
            By: {record.first_name || record["modifieduser.first_name"] || "--"}
          </div>
        </div>
      ),
    },
    {
      title: "Modified",
      dataIndex: "collection_modified_time",
      key: "modified",
      width: 150,
      render: (time) => (
        <Text className="text-xs">{formatTime(time)}</Text>
      ),
    },

  ];
  const statistics = {
    total: total,
    executed: data.filter((c) => c.status_id === 4).length,
    inProgress: data.filter((c) => c.status_id === 3 || c.status_id === 7).length,
    pending: data.filter((c) => c.status_id === 2).length,
    failed: data.filter((c) => c.status_id === 8).length,
  };

  return (
    <div className="space-y-4">
      {}
      <div className="flex items-center justify-between">
        <div>
          <Title level={3} className="!mb-0">
            Patch Configurations
          </Title>
          <Text type="secondary">
            Manage and monitor patch deployment configurations across all systems
          </Text>
        </div>
        <Tooltip title="Refresh configurations">
          <Button
            icon={<ReloadOutlined />}
            onClick={() => fetchConfigurations(page)}
            loading={loading}
          >
            Refresh
          </Button>
        </Tooltip>
      </div>

      {}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6} md={4}>
          <Card size="small">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{statistics.total}</div>
              <div className="text-xs text-slate-500">Total Configs</div>
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Card size="small">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{statistics.executed}</div>
              <div className="text-xs text-slate-500">Executed</div>
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Card size="small">
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{statistics.inProgress}</div>
              <div className="text-xs text-slate-500">In Progress</div>
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Card size="small">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-500">{statistics.pending}</div>
              <div className="text-xs text-slate-500">Pending</div>
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Card size="small">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{statistics.failed}</div>
              <div className="text-xs text-slate-500">Expired</div>
            </div>
          </Card>
        </Col>
      </Row>

      {}
      <Card style={collapsed ? { width: "calc(100vw - 8rem)" } : { width: "calc(100vw - 19rem)" }}>
        {}
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Platform</Text>
            <Select
              value={filters.platformFilter}
              onChange={(value) =>
                setFilters((prev) => ({ ...prev, platformFilter: value }))
              }
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All Platforms</Option>
              <Option value="Windows">Windows</Option>
              <Option value="Mac">Mac</Option>
              <Option value="Linux">Linux</Option>
            </Select>
          </Col>
          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Status</Text>
            <Select
              value={filters.statusFilter}
              onChange={(value) =>
                setFilters((prev) => ({ ...prev, statusFilter: value }))
              }
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All Status</Option>
              <Option value="InProgress">In Progress</Option>
              <Option value="Draft">Draft</Option>
              <Option value="Executed">Executed</Option>
              <Option value="Suspended">Suspended</Option>
              <Option value="Deployed">Deployed</Option>
              <Option value="RetryInProgress">Retry In Progress</Option>
              <Option value="Expired">Expired</Option>
            </Select>
          </Col>
          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Search</Text>
            <Input
              placeholder="Search by name or ID..."
              prefix={<SearchOutlined />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              allowClear
            />
          </Col>
        </Row>

        {}
        {error ? (
          <Empty
            description={
              <Space direction="vertical">
                <Text type="danger">Failed to load configurations</Text>
                <Button type="primary" onClick={() => fetchConfigurations(page)}>
                  Retry
                </Button>
              </Space>
            }
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <Table
              rowKey="collection_id"
              columns={columns}
              dataSource={filteredData}
              loading={loading}
              pagination={{
                current: page,
                pageSize: 25,
                total: total,
                showTotal: (total) => `Total ${total.toLocaleString()} configurations`,
                showSizeChanger: false,
              }}
              size="small"
              scroll={{ x: 1400 }}
              onChange={handleTableChange}
            />
          </div>
        )}
      </Card>
    </div>
  );
};

export default Configurations;