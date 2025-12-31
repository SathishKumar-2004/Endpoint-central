import React, { useEffect, useState, useMemo } from "react";
import {
  Card,
  Col,
  Row,
  Typography,
  Spin,
  Descriptions,
  Tag,
  Tabs,
  Select,
  Table,
  Layout,
  Menu,
} from "antd";
import { useParams } from "react-router-dom";
import axios from "axios";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { Option } = Select;
const { Sider, Content } = Layout;

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(ms).toLocaleString();
  } catch {
    return "--";
  }
};

const licenseTypeMap = {
  1: "Commercial",
  2: "Non-commercial",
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

const archTypeMap = {
  "32-bit" : "32 Bit",
  "64-bit" : "64 Bit"
}

const DISK_COLORS = ["#ef4444", "#22c55e"];

const hardwareMenuItems = [
  { key: "bios", label: "BIOS" },
  { key: "harddisk", label: "Disk" },
  { key: "memory", label: "Memory" },
  { key: "processor", label: "Processor" },
  { key: "motherboard", label: "Motherboard" },
  { key: "network", label: "Network" },
  { key: "keyboard", label: "Keyboard" },
  { key: "pointingdevice", label: "Pointing Device" },
  { key: "sound", label: "Sound" },
  { key: "video", label: "Video" },
  { key: "usbcontroller", label: "USB Controller" },
  { key: "usb", label: "USB Hub" },
];

const InventoryComputerDetail = () => {
  const { resid } = useParams();
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [total, setTotal] = useState(0);

  const [softwareData, setSoftwareData] = useState([]);
  const [softwareLoading, setSoftwareLoading] = useState(true);
  const [softwareError, setSoftwareError] = useState(null);
  const [hardwareData, setHardwareData] = useState(null);
  const [hardwareLoading, setHardwareLoading] = useState(true);
  const [hardwareError, setHardwareError] = useState(null);
  const [selectedHardware, setSelectedHardware] = useState("bios");
  const [licenseFilter, setLicenseFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState("all");
  const [complianceFilter, setComplianceFilter] = useState("all");
  const [archFilter, setArchFilter] = useState("all");

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_BACKEND_URL;

    const fetchSummary = async () => {
      try {
        setSummaryLoading(true);
        setSummaryError(null);
        const res = await axios.get(`${baseUrl}/inventory/computerdetails`, {
          params: { resid },
        });
        setSummaryData(
          res.data?.message_response?.compdetailssummary || null
        );
      } catch (e) {
        console.error(e);
        setSummaryError(e);
      } finally {
        setSummaryLoading(false);
      }
    };
    const fetchHardware = async () => {
      try {
        setHardwareLoading(true);
        setHardwareError(null);
        const res = await axios.get(
          `${baseUrl}/inventory/computerhardware`,
          { params: { resid } }
        );
        setHardwareData(res.data.hardware || null);

      } catch (e) {
        console.error(e);
        setHardwareError(e);
      } finally {
        setHardwareLoading(false);
      }
    };

    fetchSummary();
    fetchHardware();
  }, [resid]);

  const fetchSoftware = async (pageNo = page) => {
      try {
        setSoftwareLoading(true);
        setSoftwareError(null);
        const baseUrl = import.meta.env.VITE_BACKEND_URL;
        const res = await axios.get(
          `${baseUrl}/inventory/installedsoftware`,
          { params: { resid ,
            page:pageNo,
            licensetypefilter:licenseFilter === "all"?undefined:licenseFilter,
            accesstypefilter:accessFilter === "all"?undefined:accessFilter,
            compliancestatusfilter:complianceFilter==="all"?undefined:complianceFilter,
            oscompatibilityfilter:archFilter==="all"?undefined:archFilter,
          },
         }
        );
        const msg = res.data?.message_response;
        setSoftwareData(msg?.installedsoftware || []);
        setTotal(msg?.total || 0);
        setPage(msg?.page || pageNo);
      } catch (e) {
        console.error(e);
        setSoftwareError(e);
      } finally {
        setSoftwareLoading(false);
      }
    };

     useEffect(() => {
        fetchSoftware(1);
      }, []);
  useEffect(()=>{
    fetchSoftware(1);
  },[resid,licenseFilter, accessFilter, complianceFilter, archFilter])

  const asset = summaryData?.asset_summary || {};
  const os = summaryData?.computer_os_summary || {};
  const disk = summaryData?.computer_disk_summary || {};
  const comp = summaryData?.computer_summary || {};
  const hw = summaryData?.computer_hardware_summary || {};
  const nic = (summaryData?.computer_network_adapter_summary || [])[0];

  const diskPieData = [
    { name: "Used", value: Number(disk.used_space || 0) },
    { name: "Free", value: Number(disk.free_space || 0) },
  ].filter((d) => d.value > 0);
  const architectureOptions = useMemo(() => {
    const set = new Set();
    softwareData.forEach((s) => {
      if (s.architecture) set.add(s.architecture);
    });
    return Array.from(set);
  }, [softwareData]);
  const softwareColumns = [
    {
      title: "Software",
      dataIndex: "software_name",
      key: "name",
      render: (text, record) => (
        <div>
          <div className="font-medium text-sm">{text}</div>
          <div className="text-xs text-slate-500">
            {record.software_version || "--"}
          </div>
        </div>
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
      title: "Architecture",
      dataIndex: "architecture",
      key: "arch",
      render: (text) => text || "--",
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
  const buildHardwareRows = (hardwareDataArg, selectedHardwareArg) => {
    if (!hardwareDataArg) return [];

    let rows = [];

   const push = (title, value) => {
    if (value === undefined || value === null || value === "") return;
    rows.push({
      key: `${selectedHardwareArg}-${title}`,
      detail: `${title} : ${value}`,
    });
  };

    switch (selectedHardwareArg) {
    case "bios": {
      const b = hardwareDataArg.biosDetails?.[0];
      if (!b) break;
      push("Name", b.hardwareName);
      push("Manufacturer", b.hardwareManufacturer);
      push("Version", b.biosVersion);
      push("SMBIOS Version", b.biosSMBIOSVersion);
      push("Released Date", b.biosReleasedDate);
      push("Status", b.hardwareStatus);
      push("Status Description", b.hardwareStatusDescription);
      push("Detected Time", b.hardwareDetectdTime);
      break;
    }

    case "harddisk": {
      const ld = hardwareDataArg.logicalDiskDetails?.[0];
      const dd = hardwareDataArg.diskDriveDetails?.find(
        (d) => d.hardwareDeviceID === ld?.associatedDiskDriveDeviceID
      ) || hardwareDataArg.diskDriveDetails?.[0];

      if (ld) {
        push("Logical Disk", ld.logicalDiskName);
        push("Drive Type", ld.logicalDiskDriveType);
        push("File System", ld.fileSystem);
        push("Total Size", ld.totalSizeInGB);
        push("Free Space", ld.freeSpace);
        push("Used %", ld.usedSpacePercentage + " %");
        push("Free %", ld.freeSpacePercentage + " %");
      }
      if (dd) {
        push("Disk Device", dd.diskDriveName);
        push("Model", dd.hardwareName);
        push("Manufacturer", dd.hardwareManufacturer);
        push("Status", dd.hardwareStatus);
        push("Total Size (GB)", dd.totalSizeInGB);
        push("Free Size (GB)", dd.freeSizeInGB);
        push("Bytes / Sector", dd.bytesPerSector);
        push("Storage Medium", dd.storageMedium);
        push("Detected Time", dd.hardwareDetectdTime);
      }
      break;
    }

    case "memory": {
      const pm = hardwareDataArg.physicalMemoryDetails?.[0];
      const slot = hardwareDataArg.physicalMemorySlotDetails?.[0];
      if (pm) {
        push("Total Capacity", pm.capacity);
        push("Type (code)", pm.memoryType);
        push("Total Slots", pm.noOfSlots);
        push("Used Slots", pm.userSlots);
      }
      if (slot) {
        push("Slot Label", slot.bankLabel);
        push("Device Locator", slot.deviceLocator);
        push("Module Capacity", slot.capacity);
        push("Module Type", slot.memoryType);
        push("Module Speed", slot.speed);
        push("Manufacturer", slot.hardwareManufacturer);
        push("Status", slot.hardwareStatus);
        push("Detected Time", slot.hardwareDetectdTime);
      }
      break;
    }

    case "processor": {
      const cpuList = hardwareDataArg.processorDetails || [];
      cpuList.forEach((cpu, idx) => {
        const prefix = cpuList.length > 1 ? `CPU ${idx + 1}` : "CPU";
        push(`${prefix} Name`, cpu.hardwareName);
        push(`${prefix} Manufacturer`, cpu.hardwareManufacturer);
        push(`${prefix} Cores`, cpu.noOfCores);
        push(`${prefix} Clock Speed`, cpu.clockSpeed);
        push(`${prefix} Status`, cpu.hardwareStatus);
        push(`${prefix} Family`, cpu.processorFamily);
      });
      break;
    }

    case "motherboard": {
      const mb = hardwareDataArg.motherBoardDetails?.[0];
      if (!mb) break;
      push("Product", mb.product);
      push("Manufacturer", mb.hardwareManufacturer);
      push("Serial Number", mb.serialNumber);
      push("Version", mb.version);
      push("Primary Bus Type", mb.primaryBusType);
      push("Secondary Bus Type", mb.secondaryBusType);
      push("Status", mb.hardwareStatus);
      push("Detected Time", mb.hardwareDetectdTime);
      break;
    }

    case "network": {
      const na = hardwareDataArg.networkAdapterDetails?.[0];
      if (!na) break;
      push("Adapter Name", na.hardwareName);
      push("MAC Address", na.hardwareDeviceID);
      push("IP Address", na.ipAddress);
      push("Subnet", na.ipSubnet);
      push("Gateway", na.defaultIPGateway);
      push("DNS Domain", na.dnsDomain);
      push("DNS Hostname", na.dnsHostName);
      push("DHCP Server", na.dhcpServer);
      push("DHCP Enabled", na.isDHCPEnabled ? "Yes" : "No");
      push("DHCP Lease Expiry", na.dhcpExpired);
      push("Connection Status", na.connectionStatus);
      push("Status", na.hardwareStatus);
      break;
    }

    case "keyboard": {
      const k = hardwareDataArg.keyboardDetails?.[0];
      if (!k) break;
      push("Name", k.hardwareName);
      push("Manufacturer", k.hardwareManufacturer);
      push("Status", k.hardwareStatus);
      push("Detected Time", k.hardwareDetectdTime);
      break;
    }

    case "pointingdevice": {
      const list = hardwareDataArg.pointingDeviceDetails || [];
      list.forEach((m, idx) => {
        const prefix = list.length > 1 ? `Device ${idx + 1}` : "Device";
        push(`${prefix} Name`, m.hardwareName);
        push(`${prefix} Type`, m.pointingDeviceType);
        push(`${prefix} Interface`, m.deviceInterface);
        push(`${prefix} Buttons`, m.numberOfButtons);
        push(`${prefix} Status`, m.hardwareStatus);
        push(`${prefix} Location`, m.locationPath);
      });
      break;
    }

    case "sound": {
      const s = hardwareDataArg.soundDeviceDetails?.[0];
      if (!s) break;
      push("Name", s.hardwareName);
      push("Manufacturer", s.hardwareManufacturer);
      push("Status", s.hardwareStatus);
      push("Detected Time", s.hardwareDetectdTime);
      break;
    }

    case "video": {
      const v = hardwareDataArg.videoControllerDetails?.[0];
      if (!v) break;
      push("Adapter", v.hardwareName);
      push("Manufacturer", v.hardwareManufacturer);
      push("Driver Version", v.driverVersion);
      push("Adapter RAM", v.adapterRam);
      push("Compatibility", v.adapterCompatibility);
      push("Horizontal Resolution", v.horizontalResolution);
      push("Vertical Resolution", v.verticalResolution);
      push("Status", v.hardwareStatus);
      break;
    }

    case "usbcontroller": {
      const list = hardwareDataArg.usbControllerDetails || [];
      list.forEach((u, idx) => {
        const prefix = list.length > 1 ? `Controller ${idx + 1}` : "Controller";
        push(`${prefix} Name`, u.hardwareName);
        push(`${prefix} Manufacturer`, u.hardwareManufacturer);
        push(`${prefix} Status`, u.hardwareStatus);
        push(`${prefix} Device ID`, u.hardwareDeviceID);
      });
      break;
    }

    case "usb": {
      const list = hardwareDataArg.usbHubDetails || [];
      list.forEach((u, idx) => {
        const prefix = list.length > 1 ? `Device ${idx + 1}` : "Device";
        push(`${prefix} Name`, u.hardwareName);
        push(`${prefix} Manufacturer`, u.hardwareManufacturer);
        push(`${prefix} Status`, u.hardwareStatus);
        push(`${prefix} Device ID`, u.hardwareDeviceID);
      });
      break;
    }

    default:
      break;
  }

  return rows;
};

  const hardwareRows = buildHardwareRows(hardwareData, selectedHardware);

  const hardwareColumns = [
    {
      title: "Detail",
      dataIndex: "detail",
      key: "detail",
    },
  ];
  if (summaryLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spin />
      </div>
    );
  }

  if (summaryError || !summaryData) {
    return (
      <div className="p-4">
        <Title level={4}>Unable to load computer details</Title>
        <Text type="secondary">
          Check backend logs or inventory API connectivity.
        </Text>
      </div>
    );
  }

   const handleTableChange = (pagination) => {
    const { current,newSize=pageSize } = pagination;
    console.log(pagination);
    setPage(current);
    setPageSize(newSize);
    fetchSoftware(current);
  };
  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">
          Computer Inventory – {comp.computer_name || resid}
        </Title>
        <Text type="secondary">
          Hardware, software, OS, disk and network summary
        </Text>
      </div>

      <Card>
        <Tabs defaultActiveKey="summary">
          {}
          <TabPane tab="Summary" key="summary">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Card title="Computer Summary">
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="Computer Name">
                      {comp.computer_name}
                    </Descriptions.Item>
                    <Descriptions.Item label="Primary Owner">
                      {comp.primary_owner}
                    </Descriptions.Item>
                    <Descriptions.Item label="Domain">
                      {comp.domain_name}
                    </Descriptions.Item>
                    <Descriptions.Item label="Current User">
                      {comp.currently_logged_on_user}
                    </Descriptions.Item>
                    <Descriptions.Item label="Last Logon User">
                      {comp.last_logon_user}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col xs={24} md={12}>
                <Card title="Asset Summary">
                  <Descriptions column={2} size="small">
                    <Descriptions.Item label="Total Software">
                      {asset.total_software}
                    </Descriptions.Item>
                    <Descriptions.Item label="Commercial">
                      {asset.commercial_software}
                    </Descriptions.Item>
                    <Descriptions.Item label="Non‑commercial">
                      {asset.noncommercial_software}
                    </Descriptions.Item>
                    <Descriptions.Item label="Prohibited">
                      {asset.prohibited_software}
                    </Descriptions.Item>
                    <Descriptions.Item label="Total Hardware">
                      {asset.total_hardware}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
            </Row>

            <Row gutter={[16, 16]} className="mt-4">
              <Col xs={24} md={12}>
                <Card title="OS Summary">
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="OS Name">
                      {os.os_name}
                    </Descriptions.Item>
                    <Descriptions.Item label="Version">
                      {os.os_version}
                    </Descriptions.Item>
                    <Descriptions.Item label="Service Pack">
                      {os.os_service_pack}
                    </Descriptions.Item>
                    <Descriptions.Item label="Build Number">
                      {os.os_build_number}
                    </Descriptions.Item>
                    <Descriptions.Item label="Product ID">
                      {os.product_id}
                    </Descriptions.Item>
                    <Descriptions.Item label="Registered To">
                      {os.registered_to}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col xs={24} md={12}>
                <Card title="Disk Usage">
                  {diskPieData.length === 0 ? (
                    <Text type="secondary">No disk usage data.</Text>
                  ) : (
                    <div style={{ width: "100%", height: 220 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Tooltip />
                          <Legend />
                          <Pie
                            data={diskPieData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                          >
                            {diskPieData.map((entry, index) => (
                              <Cell
                                key={entry.name || index}
                                fill={
                                  DISK_COLORS[index % DISK_COLORS.length]
                                }
                              />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                  <div className="mt-3 text-xs text-slate-500">
                    Total: {disk.total_size || "--"} GB · Used:{" "}
                    {disk.used_space || "--"} GB · Free:{" "}
                    {disk.free_space || "--"} GB
                  </div>
                </Card>
              </Col>
            </Row>

            <Row gutter={[16, 16]} className="mt-4">
              <Col xs={24} md={12}>
                <Card title="Hardware Summary">
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="Model">
                      {hw.device_model}
                    </Descriptions.Item>
                    <Descriptions.Item label="Type">
                      {hw.device_type}
                    </Descriptions.Item>
                    <Descriptions.Item label="Manufacturer">
                      {hw.device_manufacturer}
                    </Descriptions.Item>
                    <Descriptions.Item label="Serial Number">
                      {hw.serial_number}
                    </Descriptions.Item>
                    <Descriptions.Item label="Memory (MB)">
                      {hw.memory}
                    </Descriptions.Item>
                    <Descriptions.Item label="Processor">
                      {hw.processor}
                    </Descriptions.Item>
                    <Descriptions.Item label="Warranty Expiry">
                      {hw.warranty_expiry_date}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col xs={24} md={12}>
                <Card title="Network Adapter">
                  {nic ? (
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="Adapter Name">
                        {nic.adapter_name}
                      </Descriptions.Item>
                      <Descriptions.Item label="MAC">
                        {nic.mac_address}
                      </Descriptions.Item>
                      <Descriptions.Item label="IP Address">
                        {nic.ip_address}
                      </Descriptions.Item>
                      <Descriptions.Item label="Gateway">
                        {nic.gateway}
                      </Descriptions.Item>
                      <Descriptions.Item label="DHCP Server">
                        {nic.dhcp_server}
                      </Descriptions.Item>
                      <Descriptions.Item label="DHCP Status">
                        <Tag>{nic.dhcp_status}</Tag>
                      </Descriptions.Item>
                    </Descriptions>
                  ) : (
                    <Text type="secondary">No network adapter info.</Text>
                  )}
                </Card>
              </Col>
            </Row>
          </TabPane>

          {}
          <TabPane tab="Software" key="software">
            <div className="space-y-4">
              <Row gutter={[16, 16]}>
                <Col xs={24} md={6}>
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
                <Col xs={24} md={6}>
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
                <Col xs={24} md={6}>
                  <Text className="block text-xs text-slate-500 mb-1">
                    Architecture
                  </Text>
                  <Select
                    value={archFilter}
                    onChange={setArchFilter}
                    size="small"
                    style={{ width: "100%" }}
                  >
                    <Option value="all">All</Option>
                    <Option value="32-bit">32 Bit</Option>
                    <Option value="64-bit">64 Bit</Option>

                  </Select>
                </Col>
              </Row>

              <Table
                rowKey={(record) =>
                  `${record.software_id}-${record.component_id}`
                }
                loading={softwareLoading}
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
              {softwareError && (
                <Text type="secondary">
                  Failed to load software list for this computer.
                </Text>
              )}
            </div>
          </TabPane>

          {}
          <TabPane tab="Hardware" key="hardware">
            <Layout style={{ minHeight: 300 }}>
              <Sider
                width={200}
                style={{
                  background: "#fff",
                  borderRight: "1px solid #f0f0f0",
                }}
              >
                <Menu
                  mode="inline"
                  selectedKeys={[selectedHardware]}
                  onClick={(e) => setSelectedHardware(e.key)}
                  style={{ height: "100%", borderRight: 0 }}
                  items={hardwareMenuItems}
                />
              </Sider>

              <Content style={{ padding: "16px" }}>
                {hardwareLoading ? (
                  <Spin />
                ) : hardwareError ? (
                  <Text type="secondary">
                    Failed to load hardware details for this computer.
                  </Text>
                ) : hardwareRows.length === 0 ? (
                  <Text type="secondary">
                    No data for selected hardware.
                  </Text>
                ) : (
                  <Table
                    rowKey="key"
                    columns={hardwareColumns}
                    dataSource={hardwareRows}
                    size="small"
                    pagination={false}
                  />
                )}
              </Content>
            </Layout>
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default InventoryComputerDetail;