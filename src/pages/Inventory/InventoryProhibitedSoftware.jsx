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

const liveStatusMap = {
  1: { label: "Live", color: "green" },
  2: { label: "Down", color: "red" },
  3: { label: "Unknown", color: "default" },
};

const InventoryProhibitedSoftware = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [uninstallFilter, setUninstallFilter] = useState("all");
  const [installerFilter, setInstallerFilter] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedSoftware, setSelectedSoftware] = useState(null);
  const [computers, setComputers] = useState([]);
  const [computersLoading, setComputersLoading] = useState(false);
  const [computersError, setComputersError] = useState(null);

  const navigate = useNavigate();

  const fetchPage = async (pageNo = page) => {
    try {
      setLoading(true);
      setError(null);
      const baseUrl = import.meta.env.VITE_BACKEND_URL;

      const res = await axios.get(`${baseUrl}/inventory/prohibitedsoftware`, {
        params: {
          page: pageNo,
          uninstallsupportfilter:
            uninstallFilter === "all" ? undefined : uninstallFilter,
          installerformatfilter:
            installerFilter === "all" ? undefined : installerFilter,
        },
      });

      const msg = res.data?.message_response;
      setData(msg?.prohibitedsw || []);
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
  }, [uninstallFilter, installerFilter]);

  const handleTableChange = (pagination) => {
    const { current} = pagination;
    setPage(current);
    fetchPage(current);
  };

  const openDetectedComputers = async (record) => {
    try {
      setSelectedSoftware(record);
      setDrawerOpen(true);
      setComputersLoading(true);
      setComputersError(null);

      const baseUrl = import.meta.env.VITE_BACKEND_URL;
      const res = await axios.get(
        `${baseUrl}/inventory/prohibitedsoftwarecomputers`,
        { params: { prohibitedswid: record.software_id } }
      );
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
      key: "name",
      render: (text, record) => (
        <a onClick={() => openDetectedComputers(record)}>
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
      key: "manufacturer",
      render: (text) => text || "--",
    },
    {
      title: "Installer Format",
      dataIndex: "installed_format",
      key: "format",
      render: (text) => text || "--",
    },
    {
      title: "Uninstall Support",
      dataIndex: "is_uninstallable",
      key: "uninstallable",
      render: (text) => {
        const val = text || "No";
        return (
          <Tag color={val === "Yes" ? "green" : "default"}>
            {val}
          </Tag>
        );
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
      key: "os_name",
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
      key: "architecture",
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
      title: "Prohibited Counts",
      key: "counts",
      render: (_, record) => (
        <div className="text-xs">
          <div>Total: {record.total_prohibited_count ?? 0}</div>
          <div>
            Approved: {record.approved_prohibited_count ?? 0} · Pending:{" "}
            {record.pending_approval_count ?? 0}
          </div>
          <div>
            Rejected: {record.rejected_prohibited_count ?? 0} · Not requested:{" "}
            {record.not_requested_count ?? 0}
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">
          Inventory – Prohibited Software
        </Title>
        <Text type="secondary">
          Prohibited applications with install counts and detected computers
        </Text>
      </div>

      <Card>
        {}
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Uninstall Support
            </Text>
            <Select
              value={uninstallFilter}
              onChange={setUninstallFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="Yes">Supports uninstall</Option>
              <Option value="No">Does not support uninstall</Option>
            </Select>
          </Col>

          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Installer Format
            </Text>
            <Select
              value={installerFilter}
              onChange={setInstallerFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="MSI">MSI</Option>
              <Option value="EXE">EXE</Option>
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
            Failed to load prohibited software inventory. Check backend logs.
          </Text>
        )}
      </Card>

      <Drawer
        title={
          selectedSoftware
            ? `Detected Computers – ${
                selectedSoftware.display_name || selectedSoftware.software_name
              }`
            : "Detected Computers"
        }
        placement="right"
        width={720}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        destroyOnClose
      >
        {computersLoading ? (
          <div className="flex h-full items-center justify-center">
            <Spin />
          </div>
        ) : computersError ? (
          <Text type="secondary">
            Failed to load computers for this prohibited software.
          </Text>
        ) : (
          <Table
            rowKey="resource_id"
            columns={computerColumns}
            dataSource={computers}
            size="small"
            pagination={{ pageSize: 15 }}
          />
        )}
      </Drawer>
    </div>
  );
};

export default InventoryProhibitedSoftware;