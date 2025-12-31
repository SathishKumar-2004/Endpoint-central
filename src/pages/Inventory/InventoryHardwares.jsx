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

const liveStatusMap = {
  1: { label: "Live", color: "green" },
  2: { label: "Down", color: "red" },
  3: { label: "Unknown", color: "default" },
};

const InventoryHardwares = () => {
  const [hardwareData, setHardwareData] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [domainFilterData, setDomainFilterData] = useState([]);
  const [branchFilterData, setBranchFilterData] = useState([]);
  const [hwTypeFilterData, setHwTypeFilterData] = useState([]);
  const [manufacturerFilterData, setManufacturerFilterData] = useState([]);

  const [domainFilter, setDomainFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [hwTypeFilter, setHwTypeFilter] = useState("all");
  const [manufacturerFilter, setManufacturerFilter] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedHardware, setSelectedHardware] = useState(null);
  const [computers, setComputers] = useState([]);
  const [computersLoading, setComputersLoading] = useState(false);
  const [computersError, setComputersError] = useState(null);

  const navigate = useNavigate();

  const fetchHardwarePage = async (pageNo = page) => {
    try {
      setLoading(true);
      setError(null);
      const baseUrl = import.meta.env.VITE_BACKEND_URL;

      const res = await axios.get(`${baseUrl}/inventory/hardwares`, {
        params: {
          page: pageNo,
          domainfilter: domainFilter === "all" ? undefined : domainFilter,
          branchofficefilter:
            branchFilter === "all" ? undefined : branchFilter,
          hardwaretypefilter:
            hwTypeFilter === "all" ? undefined : hwTypeFilter,
          manufacturerfilter:
            manufacturerFilter === "all" ? undefined : manufacturerFilter,
        },
      });

      const serverFilterRes = await axios.get(`${baseUrl}/props/serverproperties`);
      const filterParamsRes= await axios.get(`${baseUrl}/props/filterparams`);
      const msg = res.data?.message_response;
      const serverFilter = serverFilterRes.data?.message_response?.serverproperties;
      const filterParams = filterParamsRes.data?.message_response?.filterparams;
      setHardwareData(msg?.hardware || []);
      setBranchFilterData(serverFilter.branch_offices);
      setDomainFilterData(serverFilter.domains);
      setHwTypeFilterData(filterParams.hardware_type_filter_params.params);
      setManufacturerFilterData(filterParams.hardware_manufacturer_filter_params.params);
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
    fetchHardwarePage(1);

  }, []);
  useEffect(() => {
    fetchHardwarePage(1);
  }, [domainFilter, branchFilter, hwTypeFilter, manufacturerFilter]);

 const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchHardwarePage(current);
  };
  const openWhereInstalled = async (record) => {
    try {
      setSelectedHardware(record);
      setDrawerOpen(true);
      setComputersLoading(true);
      setComputersError(null);

      const baseUrl = import.meta.env.VITE_BACKEND_URL;
      const res = await axios.get(
        `${baseUrl}/inventory/hardwarecomputers`,
        { params: { hwid: record.hardware_id } }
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
  const hardwareColumns = [
    {
      title: "Hardware",
      dataIndex: "hardware_name",
      key: "name",
      render: (text, record) => (
        <a onClick={() => openWhereInstalled(record)}>
          <div className="font-medium text-sm">{text}</div>
          <div className="text-xs text-slate-500">
            Type: {record.hw_type_description || "--"}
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
            navigate(`/inventory/computers/${record.resource_id}`)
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
      title: "Description",
      dataIndex: "computer_description",
      key: "desc",
      render: (text) => text || "--",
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
      key: "live",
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
          Inventory – Hardware
        </Title>
        <Text type="secondary">
          Global hardware inventory with type, manufacturer and installation counts
        </Text>
      </div>

      <Card>

        <Row gutter={[16, 16]} className="mb-4">

          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Domain
            </Text>
            <Select
              value={domainFilter}
              onChange={setDomainFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              {domainFilterData.map((val)=>(
                <Option value={val}>{val}</Option>
              ))}
            </Select>
          </Col>

          <Col xs={24} md={6}>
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
              {branchFilterData.map((val)=>(
                <Option value={val}>{val}</Option>
              ))}
            </Select>
          </Col>

          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Hardware Type
            </Text>
            <Select
              value={hwTypeFilter}
              onChange={setHwTypeFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              {hwTypeFilterData.map((val)=>(
                <Option value={val}>{val}</Option>
              ))}
            </Select>
          </Col>

          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Manufacturer
            </Text>
            <Select
              value={manufacturerFilter}
              onChange={setManufacturerFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
             {manufacturerFilterData.map((val)=>(
                <Option value={val}>{val}</Option>
             ))}
            </Select>
          </Col>
        </Row>

        <Table
          rowKey="hardware_id"
          loading={loading}
          columns={hardwareColumns}
          dataSource={hardwareData}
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
            Failed to load hardware inventory. Check backend logs.
          </Text>
        )}
      </Card>

      <Drawer
        title={
          selectedHardware
            ? `Detected Computers – ${selectedHardware.hardware_name}`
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
            Failed to load computers for this hardware.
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

export default InventoryHardwares;