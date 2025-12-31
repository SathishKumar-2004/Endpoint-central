import React, { useEffect, useState } from "react";
import {
  Card,
  Typography,
  Row,
  Col,
  Select,
  InputNumber,
  Table,
  Tag,
  Input,
  Flex,
  Button,
  message,
  Space,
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

const installStatusMap = {
  21: { label: "Yet to install", color: "default" },
  22: { label: "Installed", color: "green" },
  23: { label: "Uninstalled", color: "orange" },
  24: { label: "Yet to uninstall", color: "blue" },
  29: { label: "Installation failure", color: "red" },
};

const scanStatusMap = {
  "-1": { label: "Not done", color: "default" },
  0: { label: "Failed", color: "red" },
  1: { label: "In progress", color: "blue" },
  2: { label: "Success", color: "green" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(ms).toLocaleString();
  } catch {
    return "--";
  }
};

const InventoryScanComputers = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  const [messageApi,contextHolder] = message.useMessage();

  const [page, setPage] = useState(1);

  const [domainFilterData, setDomainFilterData] = useState([]);
  const [branchFilterData, setBranchFilterData] = useState([]);

  const [domainFilter, setDomainFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [liveFilter, setLiveFilter] = useState("all");
  const [scanFilter, setScanFilter] = useState("all");

  const navigate = useNavigate();

  const fetchScans = async (pageNo = page) => {
    try {
      setLoading(true);
      setError(null);
      const baseUrl = import.meta.env.VITE_BACKEND_URL;

      const res = await axios.get(`${baseUrl}/inventory/scancomputerslist`, {
        params: {
          page: pageNo,
          domainfilter: domainFilter === "all" ? undefined : domainFilter,
          branchofficefilter:
            branchFilter === "all" ? undefined : branchFilter,
          livestatusfilter: liveFilter === "all" ? undefined : liveFilter,
          scanstatusfilter: scanFilter === "all" ? undefined : scanFilter,
        },
      });

       const serverFilterRes = await axios.get(`${baseUrl}/props/serverproperties`);

      const msg = res.data?.message_response;
      let rows = msg?.scancomputers || [];
      const serverFilter = serverFilterRes.data?.message_response?.serverproperties;

      setBranchFilterData(serverFilter.branch_offices);
      setDomainFilterData(serverFilter.domains);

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
  }, [
    domainFilter,
    branchFilter,
    liveFilter,
    scanFilter,
  ]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchScans(current);
  };

  const onSelectChange = (newSelectedKeys) =>{
    setSelectedRowKeys(newSelectedKeys);
  }

   const hasSelected = selectedRowKeys.length > 0;

   const scanHandler = async()=>{
    try {
          setLoading(true);
          setError(null);
        const selectedResources = {
            resourceids:selectedRowKeys
        }
        const baseUrl = import.meta.env.VITE_BACKEND_URL;
        const response = await axios.post(baseUrl+"/inventory/scancomputers",selectedResources);

        if(response.data?.status === "success"){
        const status = response.data?.message_response?.computers?.status;

        messageApi.open({
        type: 'success',
        content: status,
        });

        }
        else{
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
   }

   const allScanHandler = async()=>{
    try {
          setLoading(true);
          setError(null);
        const baseUrl = import.meta.env.VITE_BACKEND_URL;
        const response = await axios.post(baseUrl+"/inventory/scanallcomputers");

        if(response.data?.status === "success"){
        const status = response.data?.message_response?.computers?.status;

        messageApi.open({
        type: 'success',
        content: status,
        });

        }
        else{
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
   }
  const columns = [
    {
      title: "Computer",
      dataIndex: "resource_name",
      key: "name",
      render: (text, record) => (
        <a onClick={() => navigate(`/inventory/computers/${record.resource_id}`)}>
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
      title: "Live Status",
      dataIndex: "computer_live_status",
      key: "live",
      render: (value) => {
        const info = liveStatusMap[value] || liveStatusMap[3];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Installation Status",
      dataIndex: "installation_status",
      key: "install",
      render: (value) => {
        const info = installStatusMap[value] || {
          label: "Unknown",
          color: "default",
        };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: "Scan Status",
      dataIndex: "scan_status",
      key: "scan_status",
      render: (value) => {
        const key = String(value);
        const info = scanStatusMap[key] || {
          label: "Unknown",
          color: "default",
        };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
     {
    title: "Scan Remarks",
    dataIndex: "scan_remarks",
    key: "scan_remarks",
    render: (text, record) => (
      <span className="text-xs text-slate-700">
        {record.scan_remarks_en || text || "--"}
      </span>
    ),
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
          Inventory – Scan Computers
        </Title>
        <Text type="secondary">
          All managed computers with live status, installation status and last scan details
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
              Live Status
            </Text>
            <Select
              value={liveFilter}
              onChange={setLiveFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="1">Live</Option>
              <Option value="2">Down</Option>
              <Option value="3">Unknown</Option>
            </Select>
          </Col>

          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">
              Scan Status
            </Text>
            <Select
              value={scanFilter}
              onChange={setScanFilter}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="-1">Not done</Option>
              <Option value="0">Failed</Option>
              <Option value="1">In progress</Option>
              <Option value="2">Success</Option>
            </Select>
          </Col>
        </Row>

         <Flex gap="middle" vertical>
      <Flex justify="right" align="center" gap="middle">
        {contextHolder}
        <Space>
        {hasSelected ? `Selected ${selectedRowKeys.length} devices` : null}
        <Button color="default" variant="solid" onClick={scanHandler} disabled={!hasSelected} loading={loading}>
          Scan
        </Button>
        <Button
        color="default" variant="solid"
        loading={loading}
        onClick={allScanHandler}
        >
      Scan all
    </Button>
    </Space>
      </Flex>
     <Table
          rowSelection={
            {
            selectedRowKeys,
            onChange:onSelectChange,

          }
        }
        rowKey="resource_id"
          loading={loading}
          columns={columns}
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
            Failed to load scan computers inventory. Check backend logs.
          </Text>
        )}
    </Flex>
      </Card>
    </div>
  );
};

export default InventoryScanComputers;