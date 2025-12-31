import React, { useState, useEffect, useContext } from "react";
import {
  Card, Table, Tag, Typography, Space, Input, Select, Button,
  Tooltip, message, Row, Col, Statistic
} from "antd";
import {
  SearchOutlined, FileOutlined, ClockCircleOutlined,
  AppleOutlined, WindowsOutlined, CloudServerOutlined,
  DownloadOutlined, CheckCircleOutlined, DatabaseOutlined
} from "@ant-design/icons";
import axios from "axios";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return "--";
  }
};

const platformIcons = {
  "Mac": <AppleOutlined style={{ fontSize: 14 }} />,
  "Windows": <WindowsOutlined style={{ fontSize: 14 }} />,
  "Linux": <CloudServerOutlined style={{ fontSize: 14 }} />
};

const patchTypeMap = {
  1: { label: "Security", color: "red" },
  2: { label: "Application", color: "blue" },
  3: { label: "Feature", color: "green" }
};

const DownloadedPatches = () => {
  const [data, setData] = useState([]);
  const [allData, setAllData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [platformFilter, setPlatformFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchText, setSearchText] = useState("");

  const { collapsed } = useContext(SidebarContext);
  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchPatches = async (pageNo = page) => {
    try {
      setLoading(true);
      const res = await axios.get(`${baseUrl}/patch/downloadedpatches`, {
        params: {
          page: pageNo,
          limit: 25,
          platform: platformFilter === "all" ? undefined : platformFilter,
          patchtype: typeFilter === "all" ? undefined : typeFilter
        }
      });

      const msg = res.data?.message_response;
      let patches = msg?.downloadedpatches || [];
      if (pageNo === 1 && platformFilter === "all" && typeFilter === "all") {
        setAllData(patches);
      }
      if (searchText) {
        const search = searchText.toLowerCase();
        patches = patches.filter(p =>
          p.patch_name?.toLowerCase().includes(search) ||
          p.bulletin_id?.toLowerCase().includes(search) ||
          p.patch_description?.toLowerCase().includes(search)
        );
      }

      setData(patches);
      setTotal(msg?.total || 0);
      setPage(msg?.page || pageNo);
    } catch (err) {
      console.error("Error fetching downloaded patches:", err);
      message.error("Failed to load downloaded patches");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatches(1);
  }, []);

  useEffect(() => {
    fetchPatches(1);
  }, [platformFilter, typeFilter]);

  const handleTableChange = (pagination) => {
    setPage(pagination.current);
    fetchPatches(pagination.current);
  };

  const handleSearch = (value) => {
    setSearchText(value);
    fetchPatches(1);
  };
  const totalSize = allData.reduce((sum, p) => sum + (p.patch_size || 0), 0);
  const platformCounts = allData.reduce((acc, p) => {
    acc[p.platform_name] = (acc[p.platform_name] || 0) + 1;
    return acc;
  }, {});
  const typeCounts = allData.reduce((acc, p) => {
    const typeLabel = patchTypeMap[p.patch_type]?.label || "Unknown";
    acc[typeLabel] = (acc[typeLabel] || 0) + 1;
    return acc;
  }, {});

  const columns = [
    {
      title: "Patch Name",
      dataIndex: "patch_name",
      key: "patch_name",
      width: 280,
      render: (name, record) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileOutlined className="text-blue-500 text-xs" />
            <Tooltip title={name}>
              <div className="font-medium text-sm">
                {name.length > 35 ? `${name.slice(0, 32)}...` : name}
              </div>
            </Tooltip>
          </div>
          <div className="text-xs text-slate-500">
            {record.patch_description?.length > 45
              ? `${record.patch_description.slice(0, 42)}...`
              : record.patch_description}
          </div>
        </div>
      ),
    },
    {
      title: "Platform",
      dataIndex: "platform_name",
      key: "platform_name",
      width: 110,
      render: (platform) => (
        <Space size={4}>
          {platformIcons[platform] || <CloudServerOutlined />}
          <Text className="text-xs">{platform}</Text>
        </Space>
      ),
    },
    {
      title: "Type",
      dataIndex: "patch_type",
      key: "patch_type",
      width: 100,
      render: (type) => (
        <Tag color={patchTypeMap[type]?.color || "default"} className="text-xs">
          {patchTypeMap[type]?.label || "Unknown"}
        </Tag>
      ),
    },
    {
      title: "Bulletin ID",
      dataIndex: "bulletin_id",
      key: "bulletin_id",
      width: 120,
      render: (id) => (
        <Tag className="font-mono text-xs">{id}</Tag>
      ),
    },
    {
      title: "Size",
      dataIndex: "patch_size",
      key: "patch_size",
      width: 90,
      render: (size) => (
        <Text className="font-mono text-xs">{formatFileSize(size)}</Text>
      ),
    },
    {
      title: "Language",
      dataIndex: "oslanguage.i18n",
      key: "language",
      width: 110,
      render: (lang) => (
        <Text className="text-xs">{lang || "English"}</Text>
      ),
    },
    {
      title: "Released",
      dataIndex: "patch_released_time",
      key: "patch_released_time",
      width: 150,
      render: (time) => (
        <div className="text-xs">
          {formatTime(time)}
        </div>
      ),
    },
    {
      title: "Downloaded",
      dataIndex: "download_time",
      key: "download_time",
      width: 150,
      render: (time) => (
        <div className="text-xs flex items-center gap-1">
          <DownloadOutlined className="text-green-500" />
          {formatTime(time)}
        </div>
      ),
    },
    {
      title: "Superseded",
      dataIndex: "superceded_by",
      key: "superceded_by",
      width: 100,
      render: (superseded) => (
        superseded === "NA" ? (
          <Tag color="green" className="text-xs">Current</Tag>
        ) : (
          <Tooltip title={`Superseded by ${superseded}`}>
            <Tag color="orange" className="text-xs">Yes</Tag>
          </Tooltip>
        )
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">Downloaded Patches</Title>
        <Text type="secondary">
          All successfully downloaded patches across platforms
        </Text>
      </div>

      {}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Total Patches</Text>}
              value={total}
              prefix={<FileOutlined className="text-blue-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Total Size</Text>}
              value={formatFileSize(totalSize)}
              prefix={<DatabaseOutlined className="text-green-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <div className="space-y-1">
              <Text className="text-xs text-slate-600 block">Platform Distribution</Text>
              <div className="flex flex-wrap gap-1 mt-2">
                {Object.entries(platformCounts).map(([platform, count]) => (
                  <Tag key={platform} color="blue" className="text-xs m-0">
                    {platform}: {count}
                  </Tag>
                ))}
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <div className="space-y-1">
              <Text className="text-xs text-slate-600 block">Type Distribution</Text>
              <div className="flex flex-wrap gap-1 mt-2">
                {Object.entries(typeCounts).map(([type, count]) => (
                  <Tag
                    key={type}
                    color={
                      type === "Security" ? "red" :
                      type === "Application" ? "blue" : "green"
                    }
                    className="text-xs m-0"
                  >
                    {type}: {count}
                  </Tag>
                ))}
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Card style={collapsed ? { width: 'calc(100vw - 8rem)' } : { width: 'calc(100vw - 19rem)' }}>
        {}
        {}
        <div className="w-full overflow-x-auto">
          <Table
            rowKey="patch_id"
            loading={loading}
            columns={columns}
            dataSource={data}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: (total) => `Total ${total} patches`,
              total,
              showSizeChanger: false,
            }}
            size="small"
            scroll={{ x: 1300 }}
            onChange={handleTableChange}
          />
        </div>
      </Card>
    </div>
  );
};

export default DownloadedPatches;