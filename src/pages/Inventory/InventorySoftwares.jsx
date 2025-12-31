import React, { useEffect, useState } from "react";
import {
  Card,
  Typography,
  Row,
  Col,
  Select,
  Input,
  Table,
  Tag,
  Drawer,
  Spin,
} from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const { Title, Text } = Typography;
const { Option } = Select;

const licenseTypeMap = {
  1: "Commercial",
  2: "Non‑commercial",
  0: "Unidentified",
};

const accessTypeMap = {
  1: { label: "Allowed", color: "green" },
  2: { label: "Prohibited", color: "red" },
  0: { label: "Not assigned", color: "default" },
};

const complianceStatusMap = {
  0: { label: "Under licensed", color: "orange" },
  1: { label: "Over licensed", color: "blue" },
  2: { label: "In compliance", color: "green" },
  3: { label: "Expired", color: "red" },
  "-1": { label: "Not available", color: "default" },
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

const InventorySoftwares = () => {
  const [softwareData, setSoftwareData] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState("");
  const [licenseFilter, setLicenseFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState("all");
  const [complianceFilter, setComplianceFilter] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedSoftware, setSelectedSoftware] = useState(null);
  const [installComputers, setInstallComputers] = useState([]);
  const [installLoading, setInstallLoading] = useState(false);
  const [installError, setInstallError] = useState(null);

  const navigate = useNavigate();

  const fetchSoftwarePage = async (pageNo = page) => {
    try {
      setLoading(true);
      setError(null);
      const baseUrl = import.meta.env.VITE_BACKEND_URL;
      const res = await axios.get(`${baseUrl}/inventory/softwares`, {
        params: {
          page: pageNo,
          licensetypefilter:
            licenseFilter === "all" ? undefined : licenseFilter,
          accesstypefilter:
            accessFilter === "all" ? undefined : accessFilter,
          compliancestatusfilter:
            complianceFilter === "all" ? undefined : complianceFilter,
        },
      });
      const msg = res.data?.message_response;
      setSoftwareData(msg?.software || []);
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
    fetchSoftwarePage(1);

  }, []);
  useEffect(() => {
    fetchSoftwarePage(1);

  }, [licenseFilter, accessFilter, complianceFilter, search]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchSoftwarePage(current);
  };

  const openWhereInstalled = async (record) => {
    try {
      setSelectedSoftware(record);
      setDrawerOpen(true);
      setInstallLoading(true);
      setInstallError(null);

      const baseUrl = import.meta.env.VITE_BACKEND_URL;
      const res = await axios.get(
        `${baseUrl}/inventory/softwarecomputers`,
        { params: { swid: record.software_id } }
      );
      const msg = res.data?.message_response;
      setInstallComputers(msg?.computers || []);
    } catch (e) {
      console.error(e);
      setInstallError(e);
    } finally {
      setInstallLoading(false);
    }
  };

  const softwareColumns = [
    {
      title: "Software",
      dataIndex: "software_name",
      key: "name",
      render: (text, record) => (
        <a onClick={() => openWhereInstalled(record)}>
          <div className="font-medium text-sm">
            {record.display_name || text}
          </div>
          <div className="text-xs text-slate-500">
            Version: {record.software_version || "-"}
          </div>
        </a>
      ),
    },
    {
      title: "Manufacturer",
      dataIndex: "manufacturer_name",
      key: "manufacturer",
      render: (text) => text || "--",
    },
    {
      title: "Type",
      dataIndex: "sw_type",
      key: "type",
      render: (value) => licenseTypeMap[value] ?? "Unidentified",
    },
    {
      title: "Access",
      dataIndex: "is_usage_prohibited",
      key: "access",
      render: (value) => {
        const info = accessTypeMap[value] || accessTypeMap[0];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Compliance",
      dataIndex: "compliant_status",
      key: "compliance",
      render: (value) => {
        if (value === "--" || value === null || value === undefined) {
          return <Tag>Not available</Tag>;
        }
        const info =
          complianceStatusMap[value] || complianceStatusMap["-1"];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Installations",
      key: "installs",
      render: (_, record) => (
        <span className="text-xs">
          Managed: {record.managed_installations ?? 0} · Network:{" "}
          {record.network_installations ?? 0}
        </span>
      ),
    },
    {
      title: "Detected Time",
      dataIndex: "detected_time",
      key: "detected",
      render: (value) => (
        <span className="text-xs text-slate-700">{formatTime(value)}</span>
      ),
    },
  ];

  const computerColumns = [
    {
      title: "Computer",
      dataIndex: "resource_name",
      key: "name",
      render: (text, record) => (
        <a
          onClick={() =>
            navigate(`/inventory/computers/${record.computer_resource_id}`)
          }
        >
          <div>
            <div className="font-medium text-sm">
              {record["managedcomputer.friendly_name"] || text}
            </div>
            <div className="text-xs text-slate-500">
              {record.fqdn_name || "--"}
            </div>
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
            {record.computer_description || "--"}
          </div>
        </div>
      ),
    },
    {
      title: "Architecture",
      dataIndex: "architecture",
      key: "arch",
      render: (text) => text || "--",
    },
    {
      title: "Live Status",
      dataIndex: "computer_live_status",
      key: "live",
      render: (value) => {
        const info = liveStatusMap[value] || liveStatusMap[3];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Last Successful Scan",
      dataIndex: "last_successful_scan",
      key: "scan",
      render: (value) => (
        <span className="text-xs text-slate-700">{formatTime(value)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">
          Inventory – Software
        </Title>
        <Text type="secondary">
          Global software inventory with license, access and compliance status
        </Text>
      </div>

      <Card>
        {}
        <Row gutter={[16, 16]} className="mb-4">

          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">
              License Type
            </Text>
            <Select
              value={licenseFilter}
              onChange={setLicenseFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="1">Commercial</Option>
              <Option value="2">Non‑commercial</Option>
              <Option value="0">Unidentified</Option>
            </Select>
          </Col>
          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">
              Access Type
            </Text>
            <Select
              value={accessFilter}
              onChange={setAccessFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="1">Allowed</Option>
              <Option value="2">Prohibited</Option>
              <Option value="0">Not assigned</Option>
            </Select>
          </Col>
          <Col xs={24} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">
              Compliance Status
            </Text>
            <Select
              value={complianceFilter}
              onChange={setComplianceFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="0">Under licensed</Option>
              <Option value="1">Over licensed</Option>
              <Option value="2">In compliance</Option>
              <Option value="3">Expired</Option>
              <Option value="-1">Not available</Option>
            </Select>
          </Col>
        </Row>

        <Table
          rowKey="software_id"
          loading={loading}
          columns={softwareColumns}
          dataSource={softwareData}

          pagination={{
            current: page,
            pageSize:25,
            showTotal:(total )=> `Total ${total} items`,
            total,
            showSizeChanger: false,
          }}
          size="small"
          onChange={handleTableChange}
        />
        {error && (
          <Text type="secondary">
            Failed to load software inventory. Check backend logs.
          </Text>
        )}
      </Card>

      <Drawer
        title={
          selectedSoftware
            ? `Installed Computers – ${
                selectedSoftware.display_name || selectedSoftware.software_name
              }`
            : "Installed Computers"
        }
        placement="right"
        width={720}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        destroyOnClose
      >
        {installLoading ? (
          <div className="flex h-full items-center justify-center">
            <Spin />
          </div>
        ) : installError ? (
          <Text type="secondary">
            Failed to load computers for this software.
          </Text>
        ) : (
          <Table
            rowKey="computer_resource_id"
            columns={computerColumns}
            dataSource={installComputers}
            size="small"
            pagination={{ pageSize: 15 }}
          />
        )}
      </Drawer>
    </div>
  );
};

export default InventorySoftwares;