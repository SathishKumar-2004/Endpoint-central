import React, { useEffect, useState, useCallback } from "react";
import {
  Card, Typography, Row, Col, Table, Tag, Spin, Descriptions, Collapse,
  Tabs, Space, message, Modal, Button
} from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { DownloadOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { Panel } = Collapse;

const severityMap = {
  "Unrated": { label: "Unrated", color: "default" },
  "Low": { label: "Low", color: "blue" },
  "Moderate": { label: "Moderate", color: "orange" },
  "Important": { label: "Important", color: "volcano" },
    "Critical": { label: "Critical", color: "red" },
};

const severityMap2 = {
  0: { label: "Unrated", color: "default" },
  1: { label: "Low", color: "blue" },
  2: { label: "Moderate", color: "orange" },
  3: { label: "Important", color: "volcano" },
  4: { label: "Critical", color: "red" },
};

const patchStatusMap = {
  "Missing": { color: "red", label: "Missing" },
  "Installed": { color: "green", label: "Installed" }
};

const rebootMap = {
  0: { label: "No reboot", color: "green" },
  1: { label: "Reboot required", color: "red" },
  2: { label: "Unknown", color: "default" },
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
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

const SystemThreats = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [vulnModal, setVulnModal] = useState({
    open: false, loading: false, vulnId: null, detail: null
  });
  const [misconfigModal, setMisconfigModal] = useState({
    open: false, loading: false, misconfigId: null, detail: null
  });
  const [patchModal, setPatchModal] = useState({
    open: false, loading: false, patchId: null, detail: null
  });

  const navigate = useNavigate();
  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchComputerDetail = useCallback(async (resourceId) => {
    try {
      const res = await axios.get(`${baseUrl}/inventory/computerdetails?resid=${resourceId}`);
      const summary = res.data?.message_response?.compdetailssummary;
      return {
        name: summary?.computer_summary?.computer_name || resourceId,
        ip: summary?.computer_network_adapter_summary?.[0]?.ip_address?.split(',')[0] || "--",
        os: summary?.computer_os_summary?.os_name || "--",
        domain: summary?.computer_summary?.domain_name || "--"
      };
    } catch {
      return { name: resourceId, ip: "--", os: "--", domain: "--" };
    }
  }, [baseUrl]);

  const fetchData = async (pageNo = 1) => {
    try {
      setLoading(true);
      const params = { page: pageNo };

      const res = await axios.get(`${baseUrl}/threats/systemreport`, { params });
      const systems = res.data?.message_response?.systemreport || [];

      const enriched = await Promise.all(
        systems.map(async (system) => {
          const computer = await fetchComputerDetail(system.resource_id);
          return { ...system, ...computer };
        })
      );

      setData(enriched);
      setTotal(Number(res.data?.metadata?.totalRecords || 0));
      setPage(Number(res.data?.metadata?.page || pageNo));
    } catch (e) {
      message.error("Failed to load system threats");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenVulnDetail = async (vulnId) => {
    setVulnModal({ open: true, loading: true, vulnId, detail: null });
    try {
      const params = { vulnerabilityid: vulnId };
      const res = await axios.get(`${baseUrl}/threats/vulnerabilities`, { params });
      const detail = res.data?.message_response?.vulnerabilities?.[0];
      setVulnModal(prev => ({ ...prev, loading: false, detail }));
    } catch (e) {
      console.error("Vuln detail error:", e);
      setVulnModal(prev => ({ ...prev, loading: false, detail: null }));
    }
  };

  const handleOpenMisconfigDetail = async (misconfigId) => {
    setMisconfigModal({ open: true, loading: true, misconfigId, detail: null });
    try {
      const params = { misconfigid: misconfigId };
      const res = await axios.get(`${baseUrl}/threats/misconfigurations`, { params });
      const detail = res.data?.message_response?.systemmisconfigurations?.[0];
      setMisconfigModal(prev => ({ ...prev, loading: false, detail }));
    } catch (e) {
      console.error("Misconfig detail error:", e);
      setMisconfigModal(prev => ({ ...prev, loading: false, detail: null }));
    }
  };

  const handleOpenPatchDetail = async (patchId) => {
    setPatchModal({ open: true, loading: true, patchId, detail: null });
    try {
      const params = { patchid: patchId };
      const res = await axios.get(`${baseUrl}/patch/allpatches`, { params });
      const detail = res.data?.message_response?.allpatches?.[0] || null;
      setPatchModal(prev => ({ ...prev, loading: false, detail }));
    } catch (e) {
      console.error("Patch detail error:", e);
      setPatchModal(prev => ({ ...prev, loading: false, detail: null }));
    }
  };

  useEffect(() => {
    fetchData(1);
  }, []);

  const handleTableChange = (pagination) => {
    setPage(pagination.current);
    fetchData(pagination.current);
  };

  const columns = [
    {
      title: "System",
      key: "system",
      width: 300,
      render: (_, record) => (
        <div className="space-y-1">
          <a
            onClick={() => navigate(`/inventory/computers/${record.resource_id}`)}
            className="font-semibold text-sm hover:text-blue-600 block"
          >
            {record.name}
          </a>
          <div className="flex gap-2 text-xs text-slate-500 flex-wrap">
            <span>{record.ip}</span>
            <span>{record.domain}</span>
            <span>{record.os}</span>
          </div>
        </div>
      ),
    },
    {
      title: "Vulnerabilities",
      key: "vulns",
      width: 140,
      render: (_, record) => (
        <div className="space-y-1">
          <div className="font-medium">{record.vulnerabilities?.length || 0}</div>
          <div className="text-xs text-slate-500">
            Critical: {record.vulnerabilities?.filter(v => v.severity === "Critical").length || 0}
          </div>
        </div>
      ),
    },
    {
      title: "Misconfigurations",
      key: "misconfigs",
      width: 160,
      render: (_, record) => (
        <div className="space-y-1">
          <div className="font-medium">{record.systemmisconfigurations?.length || 0}</div>
          <div className="text-xs text-slate-500">
            Open: {record.systemmisconfigurations?.filter(m => m.misconfig_status === "open").length || 0}
          </div>
        </div>
      ),
    },
    {
      title: "Patches",
      key: "patches",
      width: 160,
      render: (_, record) => {
        const missing = record.patches?.filter(p => p.patch_status === "Missing") || [];
        const criticalMissing = missing.filter(p => p.severity === "Critical");
        return (
          <div className="space-y-1">
            <div className="font-medium">{missing.length} Missing</div>
            <div className="text-xs text-slate-500">Critical: {criticalMissing.length}</div>
          </div>
        );
      },
    },
  ];

  const expandedRowRender = (record) => (
    <Tabs defaultActiveKey="vulns" size="small" className="mt-2">
      <TabPane tab={`Vulnerabilities (${record.vulnerabilities?.length || 0})`} key="vulns">
        <Collapse ghost size="small">
          {record.vulnerabilities?.map(v => (
            <Panel header={
              <Space className="w-20 items-center">
                <Tag color={severityMap[v.severity]?.color || "default"}>
                  {severityMap[v.severity]?.label || v.severity}
                </Tag>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenVulnDetail(v.vulnerabilityid);
                  }}
                  className="font-mono text-sm px-2 py-1 rounded border border-blue-300 bg-blue-50 hover:bg-blue-100 hover:border-blue-500 hover:text-blue-700 transition-all"
                >
                  #{v.vulnerabilityid}
                </button>
                <span className="truncate max-w-xs flex-1 font-medium">{v.vulnerabilityname.length > 80 ? v.vulnerabilityname.slice(0,80)+"..." : v.vulnerabilityname}</span>
              </Space>
            } key={v.vulnerabilityid}>
              <Descriptions size="small" column={2} className="p-2">
                <Descriptions.Item label="Version">{v.version}</Descriptions.Item>
                <Descriptions.Item label="Status">{v.vulnerability_status}</Descriptions.Item>
                <Descriptions.Item label="Updated">{formatTime(v.updatedtime)}</Descriptions.Item>
              </Descriptions>
            </Panel>
          ))}
          {record.vulnerabilities?.length > 10 && (
            <Panel header={`+${record.vulnerabilities.length - 10} more vulnerabilities`} key="more-vulns">
              <div className="text-sm text-slate-500">Click vulnerability ID above for full details</div>
            </Panel>
          )}
        </Collapse>
      </TabPane>

      <TabPane tab={`Misconfigs (${record.systemmisconfigurations?.length || 0})`} key="misconfigs">
        <Collapse ghost size="small">
          {record.systemmisconfigurations?.map(m => (
            <Panel header={
              <Space className="w-full items-center">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenMisconfigDetail(m.misconfigid);
                  }}
                  className="font-mono text-sm px-2 py-1 rounded border border-blue-300 bg-blue-50 hover:bg-blue-100 hover:border-blue-500 hover:text-blue-700 transition-all"
                >
                  #{m.misconfigid}
                </button>
                <Tag size="small" color={m.global_gpo === "applied" ? "green" : "orange"}>
                  {m.global_gpo}
                </Tag>
                <span className="flex-1 text-xs text-slate-500 ml-2">Status: {m.misconfig_status}</span>
              </Space>
            } key={m.misconfigid}>
              <Descriptions size="small" column={1} className="p-2">
                <Descriptions.Item label="Status">{m.misconfig_status}</Descriptions.Item>
                <Descriptions.Item label="GPO">{m.global_gpo}</Descriptions.Item>
                <Descriptions.Item label="Updated">{formatTime(m.updated_time)}</Descriptions.Item>
              </Descriptions>
            </Panel>
          ))}
          {record.systemmisconfigurations?.length > 10 && (
            <Panel header={`+${record.systemmisconfigurations.length - 10} more misconfigs`} key="more-misconfigs">
              <div className="text-sm text-slate-500">Click misconfig ID above for full details</div>
            </Panel>
          )}
        </Collapse>
      </TabPane>

      <TabPane tab={`Patches (${record.patches?.length || 0})`} key="patches">
        <Collapse ghost size="small">
          {record.patches?.map(p => (
            <Panel header={
              <Space className="w-full items-center">
                <Tag color={patchStatusMap[p.patchstatus]?.color || "default"}>{p.patchstatus}</Tag>
                <Tag color={severityMap[p.severity]?.color || "default"}>
                  {severityMap[p.severity]?.label || p.severity}
                </Tag>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenPatchDetail(p.patch_id);
                  }}
                  className="font-mono text-xs px-2 py-1 rounded border border-blue-300 bg-blue-50 hover:bg-blue-100 hover:border-blue-500 hover:text-blue-700 transition-all ml-1"
                >
                  #{p.patch_id}
                </button>
                <span className="truncate max-w-xs flex-1 font-medium">{p.patchname}</span>
              </Space>
            } key={p.patch_id}>
              <Descriptions size="small" column={2} className="p-2">
                <Descriptions.Item label="Vendor">{p.vendor_name}</Descriptions.Item>
                <Descriptions.Item label="Bulletin">{p.bulletinid}</Descriptions.Item>
                <Descriptions.Item label="Platform">{p.platform_name}</Descriptions.Item>
                <Descriptions.Item label="Update Type">{p.updatetype}</Descriptions.Item>
                <Descriptions.Item label="Reboot">{p.reboot_required}</Descriptions.Item>
                <Descriptions.Item label="Released">{formatTime(p.patch_released_time)}</Descriptions.Item>
              </Descriptions>
            </Panel>
          ))}
          {record.patches?.length > 10 && (
            <Panel header={`+${record.patches.length - 10} more patches`} key="more-patches">
              <div className="text-sm text-slate-500">Click patch ID above for full details</div>
            </Panel>
          )}
        </Collapse>
      </TabPane>
    </Tabs>
  );

  return (
    <div className="space-y-4 p-6">
      <div className="flex justify-between items-start">
        <div>
          <Title level={2} className="!mb-1">System Threats Overview</Title>
          <Text type="secondary" className="block">
            Comprehensive view of vulnerabilities, misconfigurations, and patches across all systems.
            Click any ID for detailed information.
          </Text>
        </div>
      </div>

      <Card style={{ width: 'calc(100vw-19rem)' }}>
        <div className="w-full overflow-x-auto">
          <Table
            rowKey="resource_id"
            loading={loading}
            columns={columns}
            dataSource={data}
            expandable={{
              expandedRowRender,
              rowExpandable: (record) =>
                (record.vulnerabilities?.length || 0) +
                (record.systemmisconfigurations?.length || 0) +
                (record.patches?.length || 0) > 0
            }}
            pagination={{
              current: page,
              pageSize: 20,
              showTotal: (total) => `Total ${total.toLocaleString()} systems`,
              total,
              showSizeChanger: false,
            }}
            size="middle"
            scroll={{ x: 'max-content' }}
            onChange={handleTableChange}
          />
        </div>
      </Card>

      {}
      <Modal
        title={`Vulnerability #${vulnModal.vulnId}`}
        open={vulnModal.open}
        onCancel={() => setVulnModal({ open: false, loading: false, vulnId: null, detail: null })}
        footer={null}
        width={700}
      >
        {vulnModal.loading ? (
          <div className="flex items-center justify-center py-12">
            <Spin size="large" />
          </div>
        ) : !vulnModal.detail ? (
          <Text type="secondary">No details available</Text>
        ) : (
          <Descriptions column={1} size="small" bordered className="mt-2">
            <Descriptions.Item label="Name">{vulnModal.detail.vulnerabilityname}</Descriptions.Item>
            <Descriptions.Item label="Severity">
              <Tag color={severityMap[vulnModal.detail.severity]?.color}>
                {severityMap[vulnModal.detail.severity]?.label}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="CVSS">{vulnModal.detail.cvss_3_score}</Descriptions.Item>
            <Descriptions.Item label="CVE IDs">{vulnModal.detail.cveids}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {}
      <Modal
        title={`Misconfiguration #${misconfigModal.misconfigId}`}
        open={misconfigModal.open}
        onCancel={() => setMisconfigModal({ open: false, loading: false, misconfigId: null, detail: null })}
        footer={null}
        width={800}
      >
        {misconfigModal.loading ? (
          <div className="flex items-center justify-center py-12">
            <Spin size="large" />
          </div>
        ) : !misconfigModal.detail ? (
          <Text type="secondary">No details available</Text>
        ) : (
          <Descriptions column={1} size="small" bordered className="mt-2">
            <Descriptions.Item label="Name">{misconfigModal.detail.misconfig_name}</Descriptions.Item>
            <Descriptions.Item label="Severity">
              <Tag color={severityMap[misconfigModal.detail.severity]?.color}>
                {severityMap[misconfigModal.detail.severity]?.label}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Platform">{misconfigModal.detail.os_platform}</Descriptions.Item>
            <Descriptions.Item label="Category">{misconfigModal.detail.category}</Descriptions.Item>
            <Descriptions.Item label="Description">{misconfigModal.detail.description}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {}
      <Modal
        title={`Patch #${patchModal.patchId}`}
        open={patchModal.open}
        onCancel={() => setPatchModal({ open: false, loading: false, patchId: null, detail: null })}
        footer={null}
        width={800}
      >
        {patchModal.loading ? (
          <div className="flex items-center justify-center py-12">
            <Spin size="large" />
          </div>
        ) : !patchModal.detail ? (
          <Text type="secondary">No details available</Text>
        ) : (
          <Descriptions column={1} size="small" bordered className="mt-2">
            <Descriptions.Item label="Name">{patchModal.detail.patch_name}</Descriptions.Item>

            <Descriptions.Item label="Severity">
              <Tag color={severityMap2[patchModal.detail.severity]?.color}>
                {severityMap2[patchModal.detail.severity]?.label}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Vendor">{patchModal.detail.vendor_name}</Descriptions.Item>
            <Descriptions.Item label="Bulletin ID">{patchModal.detail.bulletin_id}</Descriptions.Item>
            <Descriptions.Item label="Patch Size">{formatSize(patchModal.detail.patch_size)}</Descriptions.Item>
            <Descriptions.Item label="Platform">{patchModal.detail.platform_name}</Descriptions.Item>
            <Descriptions.Item label="Reboot Required">
              <Tag color={rebootMap[patchModal.detail.patch_noreboot]?.color}>
                {rebootMap[patchModal.detail.patch_noreboot]?.label}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Released">{formatTime(patchModal.detail.patch_released_time)}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default SystemThreats;