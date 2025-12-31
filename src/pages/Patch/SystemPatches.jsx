import React, { useState, useEffect, useContext } from "react";
import {
  Card, Table, Tag, Typography, Space, Statistic, Row, Col,
  Button, Tooltip, message, Breadcrumb, Descriptions
} from "antd";
import {
  ArrowLeftOutlined, CheckCircleOutlined, CloseCircleOutlined,
  SafetyCertificateOutlined, ReloadOutlined, WarningOutlined,
  HomeOutlined
} from "@ant-design/icons";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;

const severityMap = {
  "Critical": { color: "red", icon: <CloseCircleOutlined /> },
  "Important": { color: "volcano", icon: <WarningOutlined /> },
  "Moderate": { color: "orange", icon: <WarningOutlined /> },
  "Low": { color: "blue", icon: <SafetyCertificateOutlined /> },
  "Unrated": { color: "default", icon: <SafetyCertificateOutlined /> }
};

const patchStatusMap = {
  "Missing": { color: "red", label: "Missing" },
  "Installed": { color: "green", label: "Installed" },
  "Failed": { color: "volcano", label: "Failed" }
};

const approvalStatusMap = {
  "approved": { color: "green", label: "Approved" },
  "declined": { color: "red", label: "Declined" },
  "pending": { color: "orange", label: "Pending" }
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return "--";
  }
};

const SystemPatches = () => {
  const { resourceId } = useParams();
  const navigate = useNavigate();
  const { collapsed } = useContext(SidebarContext);

  const [data, setData] = useState([]);
  const [computerInfo, setComputerInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchPatches = async (pageNo = 1) => {
    try {
      setLoading(true);
      const res = await axios.get(`${baseUrl}/patch/systempatches`, {
        params: { resource_id: resourceId, page: pageNo }
      });

      const msg = res.data?.message_response?.systemreport || [];
      const patches = msg[0]?.patches || [];

      setData(patches);
      console.log(patches)
      setTotal(patches.length);
      setPage(pageNo);
    } catch (err) {
      console.error("Error fetching system patches:", err);
      message.error("Failed to load system patches");
    } finally {
      setLoading(false);
    }
  };

  const fetchComputerInfo = async () => {
    try {
      const res = await axios.get(`${baseUrl}/inventory/computerdetails`, {
        params: { resid: resourceId }
      });
      const summary = res.data?.message_response?.compdetailssummary;
      setComputerInfo({
        name: summary?.computer_summary?.computer_name || `Resource ${resourceId}`,
        ip: summary?.computer_network_adapter_summary?.[0]?.ip_address?.split(',')[0] || "--",
        os: summary?.computer_os_summary?.os_name || "--",
        domain: summary?.computer_summary?.domain_name || "--"
      });
    } catch (err) {
      console.error("Error fetching computer info:", err);
    }
  };

  useEffect(() => {
    fetchComputerInfo();
    fetchPatches(1);
  }, [resourceId]);
  const missingPatches = data.filter(p => p.patch_status === "Missing");
  const installedPatches = data.filter(p => p.patch_status === "Installed");

  const rebootRequired = missingPatches.filter(p => p.reboot_required === "required");

  const columns = [
    {
      title: "Patch Name",
      dataIndex: "patchname",
      key: "patchname",
      width: 300,
      render: (name, record) => (
        <div className="space-y-1">
          <div className="font-medium text-sm flex items-center gap-2">
            {severityMap[record.severity]?.icon}
            <Tooltip title={name}>
              <span>{name.length > 40 ? `${name.slice(0, 37)}...` : name}</span>
            </Tooltip>
          </div>
          <Text type="secondary" className="text-xs block">
            {record.patch_description?.length > 50
              ? `${record.patch_description.slice(0, 47)}...`
              : record.patch_description}
          </Text>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "patchstatus",
      key: "patchstatus",
      width: 100,
      filters: [
        { text: "Missing", value: "Missing" },
        { text: "Installed", value: "Installed" }
      ],
      onFilter: (value, record) => record.patch_status === value,
      render: (_,record) =>(
        <Tag color={patchStatusMap[record.patch_status]?.color || "default"}>
          {patchStatusMap[record.patch_status]?.label || record.patch_status}
        </Tag>
      ),
    },
    {
      title: "Severity",
      dataIndex: "severity",
      key: "severity",
      width: 110,
      filters: [
        { text: "Critical", value: "Critical" },
        { text: "Important", value: "Important" },
        { text: "Moderate", value: "Moderate" },
        { text: "Low", value: "Low" }
      ],
      onFilter: (value, record) => record.severity === value,
      sorter: (a, b) => {
        const order = { Critical: 4, Important: 3, Moderate: 2, Low: 1, Unrated: 0 };
        return (order[b.severity] || 0) - (order[a.severity] || 0);
      },
      render: (severity) => (
        <Tag color={severityMap[severity]?.color || "default"}>
          {severity}
        </Tag>
      ),
    },
    {
      title: "Bulletin ID",
      dataIndex: "bulletinid",
      key: "bulletinid",
      width: 130,
      render: (id) => <Tag className="font-mono text-xs">{id}</Tag>,
    },
    {
      title: "Update Type",
      dataIndex: "updatetype",
      key: "updatetype",
      width: 150,
      render: (_,record) => <Text className="text-xs">{record.update_type}</Text>,
    },
    {
      title: "Vendor",
      dataIndex: "vendor_name",
      key: "vendor",
      width: 120,
      render: (vendor) => <Text className="text-xs">{vendor}</Text>,
    },
    {
      title: "Platform",
      dataIndex: "platform_name",
      key: "platform",
      width: 100,
      render: (platform) => <Text className="text-xs">{platform}</Text>,
    },
    {
      title: "Reboot",
      dataIndex: "reboot_required",
      key: "reboot",
      width: 100,
      filters: [
        { text: "Required", value: "required" },
        { text: "Not Required", value: "not required" }
      ],
      onFilter: (value, record) => record.reboot_required === value,
      render: (reboot) => (
        <Tag color={reboot === "required" ? "red" : "green"} className="text-xs">
          {reboot === "required" ? "Required" : "Not Required"}
        </Tag>
      ),
    },
    {
      title: "Released",
      dataIndex: "patch_released_time",
      key: "released",
      width: 150,
      sorter: (a, b) => (a.patch_released_time || 0) - (b.patch_released_time || 0),
      render: (time) => <Text className="text-xs">{formatTime(time)}</Text>,
    },
    {
      title: "Installed Time",
      dataIndex: "installed_time",
      key: "installed",
      width: 150,
      render: (time) => <Text className="text-xs">{time==="--"?"--":formatTime(time)}</Text>,
    },
    {
      title: "Approval",
      dataIndex: "patch_approval_status",
      key: "approval",
      width: 100,
      render: (status) => (
        <Tag color={approvalStatusMap[status]?.color || "default"} className="text-xs">
          {approvalStatusMap[status]?.label || status}
        </Tag>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {}
      <Breadcrumb
        items={[
          { title: <HomeOutlined />, href: "/" },
          { title: "Patch Systems", href: "/patches/systems" },
          { title: computerInfo?.name || `System ${resourceId}` }
        ]}
        className="mb-2"
      />

      {}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">

          <div>
           <a className="hover:text-grey-700 hover:cursor-pointer " onClick={()=>navigate(`/inventory/computers/${resourceId}`)}>
             <Title level={3} className="!mb-0">
              {computerInfo?.name || `System ${resourceId}`}
            </Title>
           </a>
            <Text type="secondary">
              {computerInfo?.os} • {computerInfo?.ip} • {computerInfo?.domain}
            </Text>
          </div>
        </div>

      </div>

      {}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Total Patches</Text>}
              value={data.length}
              prefix={<SafetyCertificateOutlined className="text-blue-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Missing Patches</Text>}
              value={missingPatches.length}
              prefix={<CloseCircleOutlined className="text-red-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600, color: "#ef4444" }}
            />

          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Installed Patches</Text>}
              value={installedPatches.length}
              prefix={<CheckCircleOutlined className="text-green-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600, color: "#10b981" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Reboot Required</Text>}
              value={rebootRequired.length}
              prefix={<WarningOutlined className="text-orange-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600, color: "#f97316" }}
            />
          </Card>
        </Col>
      </Row>

      {}
      <Card style={collapsed ? { width: 'calc(100vw - 8rem)' } : { width: 'calc(100vw - 19rem)' }}>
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
              total: data.length,
              showSizeChanger: false,
            }}
            size="small"
            scroll={{ x: 1600 }}
            onChange={(pagination) => setPage(pagination.current)}
          />
        </div>
      </Card>
    </div>
  );
};

export default SystemPatches;