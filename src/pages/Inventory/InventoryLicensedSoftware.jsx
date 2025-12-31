import React, { useEffect, useState } from "react";
import {
  Card,
  Typography,
  Row,
  Col,
  Select,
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

const InventoryLicensedSoftware = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [complianceFilter, setComplianceFilter] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedSoftware, setSelectedSoftware] = useState(null);
  const [licenses, setLicenses] = useState([]);
  const [licensesLoading, setLicensesLoading] = useState(false);
  const [licensesError, setLicensesError] = useState(null);

  const [selectedLicense, setSelectedLicense] = useState(null);
  const [computers, setComputers] = useState([]);
  const [computersLoading, setComputersLoading] = useState(false);
  const [computersError, setComputersError] = useState(null);

  const navigate = useNavigate();

  const fetchPage = async (pageNo = page) => {
    try {
      setLoading(true);
      setError(null);
      const baseUrl = import.meta.env.VITE_BACKEND_URL;

      const res = await axios.get(`${baseUrl}/inventory/licensesoftwarelist`, {
        params: {
          page: pageNo,
          compliancestatusfilter:
            complianceFilter === "all" ? undefined : complianceFilter,
        },
      });

      const msg = res.data?.message_response;
      setData(msg?.licensesoftware || []);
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
    fetchPage(1);
  }, []);

  useEffect(() => {
    fetchPage(1);
  }, [complianceFilter]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchPage(current);
  };

  const openLicensesDrawer = async (record) => {
    try {
      setSelectedSoftware(record);
      setDrawerOpen(true);
      setLicensesLoading(true);
      setLicensesError(null);
      setSelectedLicense(null);
      setComputers([]);
      setComputersError(null);

      const baseUrl = import.meta.env.VITE_BACKEND_URL;
      const res = await axios.get(`${baseUrl}/inventory/softwarelicenses`, {
        params: { swid: record.software_id },
      });
      const msg = res.data?.message_response;
      const list = msg?.licenses || [];
      setLicenses(list);
      if (list.length > 0) {
        await loadComputersForLicense(list[0]);
      }
    } catch (e) {
      console.error(e);
      setLicensesError(e);
    } finally {
      setLicensesLoading(false);
    }
  };

  const loadComputersForLicense = async (license) => {
    try {
      setSelectedLicense(license);
      setComputersLoading(true);
      setComputersError(null);

      const baseUrl = import.meta.env.VITE_BACKEND_URL;
      const res = await axios.get(`${baseUrl}/inventory/licensecomputers`, {
        params: { licid: license.license_id },
      });
      const msg = res.data?.message_response;
      setComputers(msg?.computers || []);
    } catch (e) {
      console.error(e);
      setComputersError(e);
    } finally {
      setComputersLoading(false);
    }
  };

  const softwareColumns = [
    {
      title: "Software",
      dataIndex: "software_name",
      key: "software_name",
      render: (text, record) => (
        <a onClick={() => openLicensesDrawer(record)}>
          <div className="font-medium text-sm">
            {record.display_name || text}
          </div>
          <div className="text-xs text-slate-500">
            Version: {record.software_version || "--"}
          </div>
        </a>
      ),
    },
    {
      title: "Manufacturer",
      dataIndex: "manufacturer_name",
      key: "manufacturer_name",
      render: (text) => text || "--",
    },
    {
      title: "Type",
      dataIndex: "sw_type",
      key: "sw_type",
      render: (value) => licenseTypeMap[value] ?? "Unidentified",
    },
    {
      title: "Compliance",
      dataIndex: "compliant_status",
      key: "compliant_status",
      render: (value, record) => {
        if (value === "--" || value === null || value === undefined) {
          return <Tag>Not available</Tag>;
        }
        const info = complianceStatusMap[value] || complianceStatusMap["-1"];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Copies",
      key: "copies",
      render: (_, record) => (
        <span className="text-xs">
          Total: {record.total_copies ?? "--"} · Installed:{" "}
          {record.installed_copies ?? "--"} · Remaining:{" "}
          {record.remaining_copies ?? "--"}
        </span>
      ),
    },
    {
      title: "Detected Time",
      dataIndex: "detected_time",
      key: "detected_time",
      render: (value) => (
        <span className="text-xs text-slate-700">{formatTime(value)}</span>
      ),
    },
  ];

  const licenseColumns = [
    {
      title: "License Name",
      dataIndex: "license_name",
      key: "license_name",
      render: (text, record) => (
        <a
          onClick={() => loadComputersForLicense(record)}
          className={
            selectedLicense?.license_id === record.license_id
              ? "font-semibold text-blue-600"
              : ""
          }
        >
          <div className="font-medium text-sm">{text}</div>
          <div className="text-xs text-slate-500">
            Key: {record.license_key || "--"}
          </div>
        </a>
      ),
    },
    {
      title: "Edition",
      dataIndex: "invswlicenseedition.edition_name",
      key: "edition",
      render: (text) => text || "--",
    },
    {
      title: "License Type",
      dataIndex: "invswlicenseedition.license_type",
      key: "license_type",
      render: (text) => text || "--",
    },
    {
      title: "Metric",
      dataIndex: "invswlicenseedition.license_metric",
      key: "license_metric",
      render: (text) => text || "--",
    },
    {
      title: "Copies",
      dataIndex: "no_of_copies",
      key: "no_of_copies",
      render: (value) => value ?? "--",
    },
    {
      title: "Mapped Devices",
      dataIndex: "mapped_resource_count",
      key: "mapped_resource_count",
      render: (value) => value ?? 0,
    },
  ];

  const computerColumns = [
    {
      title: "Computer",
      dataIndex: "resource_name",
      key: "resource_name",
      render: (text, record) => (
        <a
          onClick={() =>
            navigate(`/inventory/computers/${record.resource_id}`)
          }
        >
          <div className="font-medium text-sm">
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
      key: "os_name",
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
      title: "System Type",
      dataIndex: "system_type",
      key: "system_type",
      render: (text) => text || "--",
    },
    {
      title: "Live Status",
      dataIndex: "computer_live_status",
      key: "computer_live_status",
      render: (value) => {
        const info = liveStatusMap[value] || liveStatusMap[3];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">
          Inventory – Licensed Software
        </Title>
        <Text type="secondary">
          Licensed applications with compliance status and associated computers
        </Text>
      </div>

      <Card>
        {}
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={6}>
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
          dataSource={data}
          pagination={{
            current: page,
            pageSize: 25,
            showTotal: (total) => `Total ${total} items`,
            total,
            showSizeChanger: false,
          }}
          size="small"
          onChange={handleTableChange}
        />
        {error && (
          <Text type="secondary">
            Failed to load licensed software inventory. Check backend logs.
          </Text>
        )}
      </Card>

      <Drawer
        title={
          selectedSoftware
            ? `Licenses – ${selectedSoftware.display_name || selectedSoftware.software_name}`
            : "Licenses"
        }
        placement="right"
        width={900}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        destroyOnClose
      >
        <div className="space-y-4">
          <div>
            <Title level={5}>Licenses</Title>
            {licensesLoading ? (
              <Spin />
            ) : licensesError ? (
              <Text type="secondary">
                Failed to load licenses for this software.
              </Text>
            ) : (
              <Table
                rowKey="license_id"
                columns={licenseColumns}
                dataSource={licenses}
                size="small"
                pagination={false}
              />
            )}
          </div>

          <div>
            <Title level={5}>
              Associated Computers
              {selectedLicense ? ` – ${selectedLicense.license_name}` : ""}
            </Title>
            {computersLoading ? (
              <Spin />
            ) : computersError ? (
              <Text type="secondary">
                Failed to load computers for this license.
              </Text>
            ) : (
              <Table
                rowKey="resource_id"
                columns={computerColumns}
                dataSource={computers}
                size="small"
                pagination={{ pageSize: 10 }}
              />
            )}
          </div>
        </div>
      </Drawer>
    </div>
  );
};

export default InventoryLicensedSoftware;