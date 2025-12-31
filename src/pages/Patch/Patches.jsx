import React, { useEffect, useState, useCallback, useContext } from "react";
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
  Tabs,
  message,
  Space,
  Button,
  Dropdown,
  Modal,
  Form,
  Alert,
  Checkbox,
  Input,
  Radio,
  Switch,
} from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  DownloadOutlined,
  DownOutlined,
  ThunderboltOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined
} from "@ant-design/icons";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;

const severityMap = {
  0: { label: "Unrated", color: "default" },
  1: { label: "Low", color: "blue" },
  2: { label: "Moderate", color: "orange" },
  3: { label: "Important", color: "volcano" },
  4: { label: "Critical", color: "red" },
};

const rebootMap = {
  0: { label: "No reboot", color: "green" },
  1: { label: "Reboot required", color: "red" },
  2: { label: "Unknown", color: "default" },
};

const statusMap = {
  211: { label: "Approved", color: "green" },
  212: { label: "Declined", color: "red" },
  0: { label: "Not Approved", color: "default" },
};

const applicableSeverityMap = {
  "Critical": { color: "red" },
  "Important": { color: "volcano" },
  "Moderate": { color: "orange" },
  "Low": { color: "blue" },
};

const rebootApplicableMap = {
  "required": { color: "red", label: "Required" },
  "not required": { color: "green", label: "Not Required" },
  "autoreboot": { color: "purple", label: "Auto Reboot" },
  "may require": { color: "orange", label: "May Require" },
};

const uninstallSupportMap = {
  0: { color: "red", label: "Not Supported" },
  1: { color: "green", label: "Supported" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleDateString();
  } catch {
    return "--";
  }
};

const formatSize = (bytes) => {
  if (!bytes) return "--";
  const sizes = ["B", "KB", "MB", "GB"];
  let size = Number(bytes);
  let i = 0;
  while (size >= 1024 && i < sizes.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(1)} ${sizes[i]}`;
};

const Patches = () => {
  const [activeTab, setActiveTab] = useState("all");
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { collapsed } = useContext(SidebarContext);

  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [messageApi, contextHolder] = message.useMessage();
  const [page, setPage] = useState(1);
  const [domainFilterData, setDomainFilterData] = useState([]);
  const [branchFilterData, setBranchFilterData] = useState([]);
  const [deployModalOpen, setDeployModalOpen] = useState(false);
  const [deployAction, setDeployAction] = useState(null);
  const [deploymentOption, setDeploymentOption] = useState("deploy");
  const [publishToSSP, setPublishToSSP] = useState(false);
  const [deployForm] = Form.useForm();
  const [allComputers, setAllComputers] = useState([]);
  const [selectedComputers, setSelectedComputers] = useState([]);
  const [deployLoading, setDeployLoading] = useState(false);
  const [computerLoading, setComputerLoading] = useState(false);
  const [deploymentPolicies, setDeploymentPolicies] = useState([]);

  const [deployedFilters, setDeployedFilters] = useState({
    domainFilter: "all",
    branchFilter: "all",
    platformFilter: "all",
    statusFilter: "all",
    severityFilter: "all",
  });

  const [supportedFilters, setSupportedFilters] = useState({
    platformFilter: "all",
    statusFilter: "all",
    severityFilter: "all",
  });

  const [applicableFilters, setApplicableFilters] = useState({
    platformFilter: "all",
    severityFilter: "all",
    vendorFilter: "all",
    updateTypeFilter: "all",
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedPatch, setSelectedPatch] = useState(null);
  const [computers, setComputers] = useState([]);
  const [computersLoading, setComputersLoading] = useState(false);
  const [computersError, setComputersError] = useState(null);

  const navigate = useNavigate();
  const baseUrl = import.meta.env.VITE_BACKEND_URL;
  const fetchDeploymentPolicies = async () => {
    try {
      const res = await axios.get(`${baseUrl}/patch/deploymentpolicies`);
      setDeploymentPolicies(res.data?.message_response?.deploymentpolicies || []);
    } catch (err) {
      console.error("Error fetching deployment policies:", err);
    }
  };

  useEffect(() => {
    fetchDeploymentPolicies();
  }, []);
  const openDeployModal = async (action) => {
    if (selectedRowKeys.length === 0) {
      messageApi.warning("Please select at least one patch");
      return;
    }
    const selectedPatches = data.filter(p =>
      selectedRowKeys.includes(p.patch_id || p.patchid)
    );
    if (action === 'uninstall') {
      const unsupportedPatches = selectedPatches.filter(p => p.patch_uninstall_status === 0);

      if (unsupportedPatches.length > 0) {
        Modal.error({
          title: "Uninstall Not Supported",
          content: (
            <div>
              <Text>The following patch(es) do not support uninstallation:</Text>
              <ul className="mt-2">
                {unsupportedPatches.map(p => (
                  <li key={p.patch_id}>
                    <Text strong>{p.patch_name || p.patchname}</Text> (ID: {p.patch_id})
                  </li>
                ))}
              </ul>
              <Text type="secondary" className="mt-2 block">
                Please deselect these patches and try again.
              </Text>
            </div>
          ),
          icon: <ExclamationCircleOutlined />,
        });
        return;
      }
    }
    const platforms = [...new Set(selectedPatches.map(p => p.platform_name))];

    if (platforms.length > 1) {
      messageApi.error("Please select patches from the same platform only");
      return;
    }

    if (platforms.length === 0 || !platforms[0]) {
      messageApi.error("Cannot determine platform for selected patches");
      return;
    }

    const platform = platforms[0];

    try {
      setComputerLoading(true);
      setDeployAction(action);
      setDeployModalOpen(true);
      setDeploymentOption("deploy");
      setPublishToSSP(false);
      const res = await axios.get(`${baseUrl}/som/computers`);
      const allComps = res.data?.message_response?.computers || [];
      const filteredComps = allComps.filter(c =>
        c.os_platform_name === platform &&
        c.installation_status === 22
      );

      setAllComputers(filteredComps);
      setSelectedComputers(filteredComps.map(c => c.resource_id));

      deployForm.setFieldsValue({
        DeploymentPolicyTemplateID: deploymentPolicies[0]?.template_id,
        forceRebootOption: 0,
      });
    } catch (err) {
      console.error("Error fetching computers:", err);
      messageApi.error("Failed to load computers");
      setDeployModalOpen(false);
    } finally {
      setComputerLoading(false);
    }
  };
  const getDeploymentType = () => {
    if (deploymentOption === "ssp") {
      return 1;
    }
    if (deploymentOption === "deploy" && publishToSSP) {
      return 2;
    }
    return 0;
  };
  const handleDeploy = async () => {
    try {
      const values = await deployForm.validateFields();

      if (selectedComputers.length === 0) {
        messageApi.warning("Please select at least one computer");
        return;
      }

      setDeployLoading(true);

      const endpoint = deployAction === 'install'
        ? '/patch/installpatch'
        : '/patch/uninstallpatch';

      const deploymentType = getDeploymentType();

      const payload = {
        PatchIDs: selectedRowKeys,
        ConfigName: values.ConfigName,
        ConfigDescription: values.ConfigDescription,
        actionToPerform: "DeployImmediately",

      };

      if(deployAction === "install"){
        payload.ResourceIDs= selectedComputers;
      payload.deploymentType=deploymentType;
      }
      if (deploymentOption === "deploy") {
        payload.DeploymentPolicyTemplateID = values.DeploymentPolicyTemplateID;
        payload.forceRebootOption = values.forceRebootOption;
      }

      const res = await axios.post(`${baseUrl}${endpoint}`, payload);

      const actionText = deploymentType === 1
        ? "published to SSP"
        : deploymentType === 2
          ? "deployed and published to SSP"
          : "deployed";

     if(res.data?.status == "success"){
         messageApi.success(
        `${selectedRowKeys.length} patch(es) ${actionText} for ${selectedComputers.length} computer(s)`
      );
     }
     else{
        messageApi.error(res.data?.error_description);
     }

      setDeployModalOpen(false);
      setSelectedRowKeys([]);
      deployForm.resetFields();
      setDeploymentOption("deploy");
      setPublishToSSP(false);
      fetchData(page, activeTab);
    } catch (err) {
      console.error(`Error ${deployAction}ing patches:`, err);
      messageApi.error(err.response?.data?.message || `Failed to ${deployAction} patches`);
    } finally {
      setDeployLoading(false);
    }
  };

  const fetchData = useCallback(async (pageNo = 1, tab = activeTab) => {
    try {
      setLoading(true);
      setError(null);

      let res;
      let msg;

      if (tab === "applicable") {
        res = await axios.get(`${baseUrl}/patch/applicablepatches`, {
          params: {
            page: pageNo,
            platform_name: applicableFilters.platformFilter === "all" ? undefined : applicableFilters.platformFilter,
            severity: applicableFilters.severityFilter === "all" ? undefined : applicableFilters.severityFilter,
            vendor_name: applicableFilters.vendorFilter === "all" ? undefined : applicableFilters.vendorFilter,
          },
        });
        msg = res.data?.message_response;
        setData(msg?.patches);
        setPage(msg?.metadata?.page || pageNo);
        setTotal(res.data?.metadata?.totalRecords || 0);
      } else if (tab === "supported") {
        try {
          res = await axios.get(`${baseUrl}/patch/supportedpatches`, {
            params: {
              page: pageNo,
              platformfilter: supportedFilters.platformFilter === "all" ? undefined : supportedFilters.platformFilter,
              approvalstatusfilter: supportedFilters.statusFilter === "all" ? undefined : supportedFilters.statusFilter,
              severityfilter: supportedFilters.severityFilter === "all" ? undefined : supportedFilters.severityFilter,
            },
          });
          msg = res.data?.message_response;
        } catch (supportedError) {
          console.warn("Supported patches API not ready:", supportedError.message);
          setData([]);
          setTotal(0);
          setPage(pageNo);
          setLoading(false);
          return;
        }
        setData(msg?.supportedpatches || msg?.allpatches || []);
        setTotal(msg?.total || 0);
        setPage(msg?.page || pageNo);
      } else {
        res = await axios.get(`${baseUrl}/patch/allpatches`, {
          params: {
            page: pageNo,
            patchstatusfilter: tab === "installed" ? "201" : tab === "missing" ? "202" : deployedFilters.statusFilter === "all" ? undefined : deployedFilters.statusFilter,
            domainfilter: deployedFilters.domainFilter === "all" ? undefined : deployedFilters.domainFilter,
            branchofficefilter: deployedFilters.branchFilter === "all" ? undefined : deployedFilters.branchFilter,
            platformfilter: deployedFilters.platformFilter === "all" ? undefined : deployedFilters.platformFilter,
            severityfilter: deployedFilters.severityFilter === "all" ? undefined : deployedFilters.severityFilter,
          },
        });
        try {
          const serverFilterRes = await axios.get(`${baseUrl}/props/serverproperties`);
          const serverFilter = serverFilterRes.data?.message_response?.serverproperties;
          setDomainFilterData(serverFilter?.domains || []);
          setBranchFilterData(serverFilter?.branch_offices || []);
        } catch (filterError) {
          console.warn("Could not fetch filter data:", filterError.message);
        }

        msg = res.data?.message_response;
        setData(msg?.allpatches || []);
        setTotal(msg?.total || 0);
        setPage(msg?.page || pageNo);
      }
    } catch (e) {
      console.error("Fetch error:", e);
      setError(e.message);
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [activeTab, deployedFilters, supportedFilters, applicableFilters]);

  useEffect(() => {
    setPage(1);
    fetchData(1, activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "supported") {
      setPage(1);
      fetchData(1, activeTab);
    }
  }, [deployedFilters, applicableFilters, activeTab]);

  useEffect(() => {
    if (activeTab === "supported") {
      setPage(1);
      fetchData(1, activeTab);
    }
  }, [supportedFilters, activeTab]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
    fetchData(current, activeTab);
  };

  const openAffectedComputers = async (record) => {
    if (activeTab === "supported" || activeTab === "applicable") {
      return;
    }

    try {
      setSelectedPatch(record);
      setDrawerOpen(true);
      setComputersLoading(true);
      setComputersError(null);

      const res = await axios.get(`${baseUrl}/patch/allpatchdetails`, {
        params: { patchid: record.patch_id },
      });
      const msg = res.data?.message_response;
      setComputers(msg?.allpatchdetails || []);
    } catch (e) {
      console.error(e);
      setComputersError(e.message);
    } finally {
      setComputersLoading(false);
    }
  };

  const onSelectChange = (newSelectedRowKeys) => {
    setSelectedRowKeys(newSelectedRowKeys);
  };

  const hasSelected = selectedRowKeys.length > 0;

  const patchActionHandler = async (action) => {
    if (!hasSelected) {
      messageApi.open({
        type: 'warning',
        content: 'Please select patches first',
      });
      return;
    }

    try {
      let endpoint;

      switch (action) {
        case 'download':
          endpoint = '/patch/downloadpatch';
          break;
        case 'approve':
          endpoint = '/patch/approvepatch';
          break;
        case 'decline':
          endpoint = '/patch/declinepatch';
          break;
        case 'unapprove':
          endpoint = '/patch/unapprovepatch';
          break;
      }

      const response = await axios.post(`${baseUrl}${endpoint}`, {
        patchids: selectedRowKeys,
      });
      if (response.data?.status === "success") {
        messageApi.open({
          type: 'success',
          content: `${action} initiated for ${selectedRowKeys.length} patches`,
        });
        fetchData(page, activeTab);
      } else {
        messageApi.open({
          type: 'error',
          content: response.data?.error_description || 'Action failed',
        });
      }
    } catch (e) {
      messageApi.open({
        type: 'error',
        content: 'Failed to perform action',
      });
    }
  };

  const renderColumns = () => {
    const baseColumns = [
      {
        title: "Patch",
        dataIndex: "patchname",
        key: "patch_name",
        width: 250,
        fixed: "left",
        render: (text, record) => (
          <div className="space-y-1">
            <div className="font-medium text-sm cursor-pointer hover:text-blue-600"
                 onClick={() => openAffectedComputers(record)}>
              {text || record.patch_name}
            </div>
            <div className="text-xs text-slate-500">
              {record.patch_description || record.update_name || "--"} • {record.kb_number || record.sqnumber || "--"}
            </div>
          </div>
        ),
      },
      {
        title: "Patch ID",
        dataIndex: "patch_id",
        key: "patch_id",
        width: 100,
        render: (_, record) => (
          <span className="text-sm text-black-700">
            {record.patch_id || record.patchid || "--"}
          </span>
        ),
      },
      {
        title: "Vendor / Bulletin",
        key: "vendor",
        width: 160,
        render: (_, record) => (
          <div className="text-xs">
            <div>{record.vendor_name || "--"}</div>
            <div className="text-slate-500">{record.bulletinid || record.bulletin_id || "--"}</div>
          </div>
        ),
      },
      {
        title: "Platform",
        dataIndex: "platform_name",
        key: "platform",
        width: 100,
        render: (text) => text ? <Tag color="blue">{text}</Tag> : "--",
      },
      {
        title: "Severity",
        dataIndex: "severity",
        key: "severity",
        width: 110,
        render: (value) => {
          if (activeTab === "applicable" && typeof value === "string") {
            const info = applicableSeverityMap[value];
            return info ? <Tag color={info.color}>{value}</Tag> : <Tag>{value}</Tag>;
          }
          const info = severityMap[value];
          return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
        },
      },
    ];

    if (activeTab === "installed") {
      return [
        ...baseColumns,
        {
          title: "Uninstall Support",
          key: "uninstall_support",
          width: 140,
          render: (_, record) => {
            const info = uninstallSupportMap[record.patch_uninstall_status];
            return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
          },
        },
        {
          title: "Status",
          key: "status",
          width: 140,
          render: (_, record) => (
            <div className="text-xs space-y-1">
              <div>Installed: {record.installed || 0}</div>
              <div>Missing: {record.missing || 0}</div>
              <div>Failed: {record.failed || 0}</div>
            </div>
          ),
        },
        {
          title: "Reboot",
          dataIndex: "patch_noreboot",
          key: "reboot",
          width: 110,
          render: (value) => {
            const info = rebootMap[value];
            return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
          },
        },
        {
          title: "Size",
          dataIndex: "patch_size",
          key: "size",
          width: 90,
          render: formatSize,
        },
        {
          title: "Released",
          dataIndex: "patch_released_time",
          key: "released",
          width: 130,
          render: formatTime,
        },
      ];
    }

    if (activeTab === "applicable") {
      return [
        ...baseColumns,
        {
          title: "Systems",
          key: "systems",
          width: 140,
          render: (_, record) => (
            <div className="text-xs space-y-1">
              <div>Installed: {record.installed_system_count || 0}</div>
              <div>Missing: {record.missing_system_count || 0}</div>
              <div>Failed: {record.failed_system_count || 0}</div>
            </div>
          ),
        },
        {
          title: "Reboot",
          dataIndex: "reboot_required",
          key: "reboot",
          width: 110,
          render: (value) => {
            const info = rebootApplicableMap[value] || rebootMap[value];
            return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
          },
        },
        {
          title: "Size",
          dataIndex: "patch_size",
          key: "size",
          width: 90,
          render: formatSize,
        },
        {
          title: "Released",
          dataIndex: "patch_released_time",
          key: "released",
          width: 130,
          render: formatTime,
        },
      ];
    }

    if (activeTab === "supported") {
      return [
        ...baseColumns,
        {
          title: "Status",
          dataIndex: "patch_status",
          key: "status",
          width: 110,
          render: (value) => {
            const info = statusMap[value];
            return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag color={statusMap[0].color}>{statusMap[0].label}</Tag>;
          },
        },
        {
          title: "Reboot",
          dataIndex: "patch_noreboot",
          key: "reboot",
          width: 90,
          render: (value) => {
            const info = rebootMap[value];
            return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
          },
        },
        {
          title: "Size",
          dataIndex: "patch_size",
          key: "size",
          width: 90,
          render: formatSize,
        },
        {
          title: "SQ Number",
          dataIndex: "sqnumber",
          key: "sqnumber",
          width: 100,
        },
        {
          title: "Released",
          dataIndex: "patch_released_time",
          key: "released",
          width: 130,
          render: formatTime,
        },
      ];
    }

    return [
      ...baseColumns,
      {
        title: "Status",
        key: "status",
        width: 140,
        render: (_, record) => (
          <div className="text-xs space-y-1">
            <div>Installed: {record.installed || 0}</div>
            <div>Missing: {record.missing || 0}</div>
            <div>Failed: {record.failed || 0}</div>
          </div>
        ),
      },
      {
        title: "Reboot",
        dataIndex: "patch_noreboot",
        key: "reboot",
        width: 110,
        render: (value) => {
          const info = rebootMap[value];
          return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
        },
      },
      {
        title: "Size",
        dataIndex: "patch_size",
        key: "size",
        width: 90,
        render: formatSize,
      },
      {
        title: "Released",
        dataIndex: "patch_released_time",
        key: "released",
        width: 130,
        render: formatTime,
      },
    ];
  };

  const renderFilters = () => {
    if (activeTab === "applicable") {
      return (
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={8} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Platform</Text>
            <Select
              value={applicableFilters.platformFilter}
              onChange={(value) => setApplicableFilters(prev => ({ ...prev, platformFilter: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All Platforms</Option>
              <Option value="Windows">Windows</Option>
              <Option value="Mac">Mac</Option>
              <Option value="Linux">Linux</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Severity</Text>
            <Select
              value={applicableFilters.severityFilter}
              onChange={(value) => setApplicableFilters(prev => ({ ...prev, severityFilter: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All</Option>
              <Option value="Critical">Critical</Option>
              <Option value="Important">Important</Option>
              <Option value="Moderate">Moderate</Option>
              <Option value="Low">Low</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Vendor</Text>
            <Select
              value={applicableFilters.vendorFilter}
              onChange={(value) => setApplicableFilters(prev => ({ ...prev, vendorFilter: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All Vendors</Option>
              <Option value="Microsoft">Microsoft</Option>
              <Option value="Google">Google</Option>
              <Option value="Ubuntu">Ubuntu</Option>
            </Select>
          </Col>
        </Row>
      );
    }

    if (activeTab === "supported") {
      return (
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={8} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Platform</Text>
            <Select
              value={supportedFilters.platformFilter}
              onChange={(value) => setSupportedFilters(prev => ({ ...prev, platformFilter: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All Platforms</Option>
              <Option value="Windows">Windows</Option>
              <Option value="Mac">Mac</Option>
              <Option value="Linux">Linux</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Approval Status</Text>
            <Select
              value={supportedFilters.statusFilter}
              onChange={(value) => setSupportedFilters(prev => ({ ...prev, statusFilter: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All Status</Option>
              <Option value="211">Approved</Option>
              <Option value="212">Declined</Option>
              <Option value="0">Not Approved</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8} md={8}>
            <Text className="block text-xs text-slate-500 mb-1">Severity</Text>
            <Select
              value={supportedFilters.severityFilter}
              onChange={(value) => setSupportedFilters(prev => ({ ...prev, severityFilter: value }))}
              size="small"
              style={{ width: "100%" }}
            >
              <Option value="all">All Severities</Option>
              <Option value="0">Unrated</Option>
              <Option value="1">Low</Option>
              <Option value="2">Moderate</Option>
              <Option value="3">Important</Option>
              <Option value="4">Critical</Option>
            </Select>
          </Col>
        </Row>
      );
    }

    return (
      <Row gutter={[16, 16]} className="mb-4">
        <Col xs={24} md={6}>
          <Text className="block text-xs text-slate-500 mb-1">Domain</Text>
          <Select
            value={deployedFilters.domainFilter}
            onChange={(value) => setDeployedFilters(prev => ({ ...prev, domainFilter: value }))}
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
            value={deployedFilters.branchFilter}
            onChange={(value) => setDeployedFilters(prev => ({ ...prev, branchFilter: value }))}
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
            value={deployedFilters.platformFilter}
            onChange={(value) => setDeployedFilters(prev => ({ ...prev, platformFilter: value }))}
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
          <Text className="block text-xs text-slate-500 mb-1">Severity</Text>
          <Select
            value={deployedFilters.severityFilter}
            onChange={(value) => setDeployedFilters(prev => ({ ...prev, severityFilter: value }))}
            size="small"
            style={{ width: "100%" }}
          >
            <Option value="all">All</Option>
            <Option value="0">Unrated</Option>
            <Option value="1">Low</Option>
            <Option value="2">Moderate</Option>
            <Option value="3">Important</Option>
            <Option value="4">Critical</Option>
          </Select>
        </Col>
      </Row>
    );
  };

  const computerColumns = [
    {
      title: "Computer",
      dataIndex: "resource_name",
      key: "name",
      render: (text, record) => (
        <a
          onClick={() =>
            navigate(`/inventory/computers/${record.managedcomputer?.resource_id || record.resource_id}`)
          }
        >
          <div className="font-medium text-sm">
            {record["managedcomputer.friendly_name"] || text}
          </div>
          <div className="text-xs text-slate-500">
            {record.fqdn_name || record.domain_netbios_name || "--"}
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
          <div className="text-slate-500">{record.branch_office_name || "--"}</div>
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
            {record.service_pack || record.oslanguage?.i18n || "--"}
          </div>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "affected_patch_status",
      key: "status",
      render: (value) => {
        const statusLabels = {
          201: { label: "Installed", color: "green" },
          202: { label: "Missing", color: "orange" },
          206: { label: "Failed", color: "red" },
        };
        const info = statusLabels[value];
        return info ? <Tag color={info.color}>{info.label}</Tag> : <Tag>--</Tag>;
      },
    },
    {
      title: "IP / MAC",
      key: "network",
      render: (_, record) => (
        <div className="text-xs">
          <div>IP: {record.ip_address || "--"}</div>
          <div>MAC: {record.mac_address || "--"}</div>
        </div>
      ),
    },
  ];

  const renderTable = (tabKey, rowKeyField = "patch_id") => (
    <div className="w-full overflow-x-auto">
      <Table
        rowKey={rowKeyField}
        rowSelection={{
          selectedRowKeys,
          onChange: onSelectChange,
        }}
        loading={loading}
        columns={renderColumns()}
        dataSource={data}
        pagination={{
          current: page,
          pageSize: 25,
          showTotal: (total) => `Total ${total.toLocaleString()} patches`,
          total,
          showSizeChanger: false,
        }}
        size="small"
        scroll={{ x: 'max-content' }}
        onChange={handleTableChange}
      />
    </div>
  );

  const renderActionButtons = () => {
    const commonButtons = (
      <>
        <Button
          icon={<DownloadOutlined />}
          onClick={() => patchActionHandler('download')}
          disabled={!hasSelected}
          size="small"
        >
          Download
        </Button>
      </>
    );

    if (activeTab === "installed") {
      return (
        <Space>
          {hasSelected && `Selected ${selectedRowKeys.length} patches`}
          {commonButtons}
          <Button
            icon={<DeleteOutlined />}
            onClick={() => openDeployModal('uninstall')}
            disabled={!hasSelected}
            danger
            size="small"
          >
            Uninstall
          </Button>
        </Space>
      );
    }

    if (activeTab === "missing") {
      return (
        <Space>
          {hasSelected && `Selected ${selectedRowKeys.length} patches`}
          {commonButtons}
          <Button
            icon={<ThunderboltOutlined />}
            onClick={() => openDeployModal('install')}
            disabled={!hasSelected}
            type="primary"
            size="small"
          >
            Install
          </Button>
        </Space>
      );
    }

    if (activeTab === "supported") {
      return (
        <Space>
          {hasSelected && `Selected ${selectedRowKeys.length} patches`}
          {commonButtons}
          <Dropdown
            menu={{
              items: [
                {
                  key: 'approve',
                  label: 'Approve',
                  onClick: () => patchActionHandler('approve'),
                },
                {
                  key: 'decline',
                  label: 'Decline',
                  onClick: () => patchActionHandler('decline'),
                },
                {
                  key: 'unapprove',
                  label: 'Unapprove',
                  onClick: () => patchActionHandler('unapprove'),
                },
              ],
            }}
            placement="bottomRight"
            trigger={['click']}
          >
            <Button size="small">
              Mark as <DownOutlined />
            </Button>
          </Dropdown>
        </Space>
      );
    }

    return (
      <Space>
        {hasSelected && `Selected ${selectedRowKeys.length} patches`}
        {commonButtons}
      </Space>
    );
  };

  return (
    <div className="space-y-4">
      {contextHolder}

      <div>
        <Title level={3} className="!mb-0">Patches</Title>
        <Text type="secondary">
          All available patches across managed systems with deployment status
        </Text>
      </div>

      <Card style={collapsed ? { width: 'calc(100vw - 8rem)' } : { width: 'calc(100vw - 19rem)' }}>
        <Tabs
          activeKey={activeTab}
          onChange={(key) => {
            setActiveTab(key);
            setSelectedRowKeys([]);
          }}
          size="small"
          tabBarExtraContent={{
            right: <span className="text-sm text-slate-500">Total: {total.toLocaleString()}</span>,
          }}
        >
          <TabPane tab="All Patches" key="all">
            {renderFilters()}
            <div className="mb-4 flex justify-end">
              {renderActionButtons()}
            </div>
            {renderTable("all")}
          </TabPane>

          <TabPane tab="Installed Patches" key="installed">
            {renderFilters()}
            <div className="mb-4 flex justify-end">
              {renderActionButtons()}
            </div>
            {renderTable("installed")}
          </TabPane>

          <TabPane tab="Missing Patches" key="missing">
            {renderFilters()}
            <div className="mb-4 flex justify-end">
              {renderActionButtons()}
            </div>
            {renderTable("missing")}
          </TabPane>

          <TabPane tab="Supported Patches" key="supported">
            {renderFilters()}
            <div className="mb-4 flex justify-end">
              {renderActionButtons()}
            </div>
            {renderTable("supported")}
          </TabPane>

          <TabPane tab="Applicable Patches" key="applicable">
            {renderFilters()}
            <div className="mb-4 flex justify-end">
              {renderActionButtons()}
            </div>
            {renderTable("applicable", "patchid")}
          </TabPane>
        </Tabs>

        {error && (
          <Text type="danger">
            Failed to load patches. Check backend logs.
          </Text>
        )}
      </Card>

      {}
      <Modal
        title={`${deployAction === 'install' ? 'Install' : 'Uninstall'} Patches`}
        open={deployModalOpen}
        onCancel={() => {
          setDeployModalOpen(false);
          deployForm.resetFields();
          setSelectedComputers([]);
          setDeploymentOption("deploy");
          setPublishToSSP(false);
        }}
        width={900}
        footer={[
          <Button key="cancel" onClick={() => {
            setDeployModalOpen(false);
            deployForm.resetFields();
            setSelectedComputers([]);
            setDeploymentOption("deploy");
            setPublishToSSP(false);
          }}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={deployLoading}
            onClick={handleDeploy}
            icon={deployAction === 'install' ? <ThunderboltOutlined /> : <DeleteOutlined />}
          >
            {deploymentOption === "ssp"
              ? `Publish to SSP for ${selectedComputers.length} Computer(s)`
              : `${deployAction === 'install' ? 'Install' : 'Uninstall'} on ${selectedComputers.length} Computer(s)`
            }
          </Button>
        ]}
      >
        {computerLoading ? (
          <div className="flex justify-center items-center h-64">
            <Spin tip="Loading computers..." />
          </div>
        ) : (
          <Form form={deployForm} layout="vertical">
            <Alert
              message={`${selectedRowKeys.length} patch(es) selected for ${deployAction}`}
              description={`Target platform: ${allComputers[0]?.os_platform_name || 'N/A'}`}
              type="info"
              showIcon
              className="mb-4"
            />

            <Form.Item
              name="ConfigName"
              label="Configuration Name"
              rules={[{ required: true, message: 'Please enter configuration name' }]}
            >
              <Input placeholder="Enter configuration name" />
            </Form.Item>

            <Form.Item
              name="ConfigDescription"
              label="Description"
              rules={[{ required: true, message: 'Please enter description' }]}
            >
              <Input.TextArea rows={2} placeholder="Enter description" />
            </Form.Item>

            {}
           { deployAction === "install" && <Form.Item label="Deployment Option">
              <Radio.Group
                value={deploymentOption}
                onChange={(e) => setDeploymentOption(e.target.value)}
              >
                <Radio value="deploy">Deploy</Radio>
                <Radio value="ssp">Publish to Self Service Portal (SSP)</Radio>
              </Radio.Group>
            </Form.Item>}

            {}
            {deploymentOption === "deploy" && (
              <>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      name="DeploymentPolicyTemplateID"
                      label="Deployment Policy"
                      rules={[{ required: true, message: 'Please select policy' }]}
                    >
                      <Select placeholder="Select deployment policy">
                        {deploymentPolicies.map(policy => (
                          <Option key={policy.template_id} value={policy.template_id}>
                            {policy.template_name}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                 {deployAction === "install" && <Col span={12}>
                    <Form.Item
                      name="forceRebootOption"
                      label="Force Reboot"
                      rules={[{ required: true }]}
                    >
                      <Select>
                        <Option value={0}>Not Configured</Option>
                        <Option value={1}>Within Deployment Window</Option>
                        <Option value={2}>Outside Deployment Window</Option>
                      </Select>
                    </Form.Item>
                  </Col>}
                </Row>

                {}
              { deployAction === "install" && <Form.Item label="Also Publish to Self Service Portal (SSP)">
                  <Switch
                    checked={publishToSSP}
                    onChange={setPublishToSSP}
                    checkedChildren="Yes"
                    unCheckedChildren="No"
                  />
                  <Text type="secondary" className="ml-2 text-xs">
                    {publishToSSP
                      ? "Patches will be deployed AND published to SSP"
                      : "Patches will only be deployed"
                    }
                  </Text>
                </Form.Item>}
              </>
            )}

            <Form.Item label="Select Target Computers">
              <div className="mb-2 flex justify-between items-center">
                <Text type="secondary">
                  {selectedComputers.length} of {allComputers.length} computers selected
                </Text>
                <Space>
                  <Button
                    size="small"
                    onClick={() => setSelectedComputers(allComputers.map(c => c.resource_id))}
                  >
                    Select All
                  </Button>
                  <Button
                    size="small"
                    onClick={() => setSelectedComputers([])}
                  >
                    Clear
                  </Button>
                </Space>
              </div>

              <div className="max-h-64 overflow-y-auto border rounded p-2">
                <Checkbox.Group
                  value={selectedComputers}
                  onChange={setSelectedComputers}
                  style={{ width: '100%' }}
                >
                  <Space direction="vertical" style={{ width: '100%' }}>
                    {allComputers.map(computer => (
                      <Checkbox key={computer.resource_id} value={computer.resource_id}>
                        <div className="flex items-center justify-between w-full">
                          <div>
                            <div className="font-medium text-sm">
                              {computer.managedcomputer?.friendly_name || computer.resource_name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {computer.os_name} • {computer.ip_address || 'No IP'}
                            </div>
                          </div>
                          <Tag color="blue" className="text-xs">
                            {computer.os_platform_name}
                          </Tag>
                        </div>
                      </Checkbox>
                    ))}
                  </Space>
                </Checkbox.Group>
              </div>
            </Form.Item>
          </Form>
        )}
      </Modal>

      {}
      <Drawer
        title={
          selectedPatch ? `Computers – ${selectedPatch.patch_name || selectedPatch.patchname}` : "Affected Computers"
        }
        placement="right"
        width={900}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        destroyOnClose
      >
        {computersLoading ? (
          <div className="flex h-full items-center justify-center">
            <Spin />
          </div>
        ) : computersError ? (
          <Text type="danger">{computersError}</Text>
        ) : (
          <Table
            rowKey="resource_id"
            columns={computerColumns}
            dataSource={computers}
            size="small"
            pagination={{ pageSize: 15 }}
            scroll={{ x: 1200 }}
          />
        )}
      </Drawer>
    </div>
  );
};

export default Patches;