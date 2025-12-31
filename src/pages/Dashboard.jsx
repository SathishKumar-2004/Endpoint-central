import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  Col,
  Row,
  Progress,
  Tag,
  Typography,
  Space,
  Spin,
  Statistic,
  Alert,
  Divider,
  Tooltip as AntTooltip,
} from "antd";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ComposedChart,
} from "recharts";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  WarningOutlined,
  ClockCircleOutlined,
  SafetyOutlined,
  BugOutlined,
  DatabaseOutlined,
  LaptopOutlined,
  ApiOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import axios from "axios";



const { Title, Text } = Typography;
const COLORS = {
  primary: "#4f46e5",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#06b6d4",
  purple: "#8b5cf6",
};

const CHART_COLORS = [
  "#4f46e5",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
  "#f97316",
];


const toNumber = (v) => {
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
};

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "N/A";
  try {
    return new Date(ms).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return "N/A";
  }
};

const formatPercent = (value, total) => {
  if (!total || total === 0) return 0;
  return Math.round((value / total) * 100);
};

const Dashboard = () => {

  const [somData, setSomData] = useState(null);
  const [inventoryData, setInventoryData] = useState(null);
  const [somRemoteOffices, setSomRemoteOffices] = useState(null);
  const [patchData, setPatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const baseUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [somRes, invRes, patchRes, remoteOffRes] = await Promise.all([
         axios.get(`${baseUrl}/som/summary`),
          axios.get(`${baseUrl}/inventory/summary`),
          axios.get(`${baseUrl}/patch/summary`),
          axios.get(`${baseUrl}/som/remote-offices`)

        ]);

        setSomData(somRes.data?.message_response?.summary);
        setInventoryData(invRes.data?.message_response?.allsummary);
        setPatchData(patchRes.data?.message_response?.summary);
        setSomRemoteOffices(remoteOffRes.data?.message_response?.remoteoffice||[])
      } catch (err) {
        console.error("Dashboard data fetch error:", err);
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [baseUrl]);
  const somMetrics = useMemo(() => {
    if (!somData) return null;

    const install = somData.installation_status_summary || {};
    const liveStatus = somData.live_status_summary || {};
    const lastContact = somData.last_contact_time_summary || {};
    const total = install.total || 0;
    const installed = install.installed || 0;
    const installCompliance = formatPercent(installed, total);

    return {
      total,
      installed,
      yetToInstall: install.yet_to_install || 0,
      installFailed: install.installation_failed || 0,
      uninstalled: install.uninstalled || 0,
      uninstallFailed: install.uninstallation_failed || 0,
      installCompliance,
      live: liveStatus.live || 0,
      down: liveStatus.down || 0,
      unknown: liveStatus.unknown || 0,
      lastContact,

    };
  }, [somData]);
  const inventoryMetrics = useMemo(() => {
    if (!inventoryData) return null;

    const audit = inventoryData.audit_summary || {};
    const software = inventoryData.software_summary || {};
    const compliance = inventoryData.software_compliance_summary || {};
    const os = inventoryData.computer_by_os || {};
    const warranty = inventoryData.warranty_summary || {};

    const scanSuccess = toNumber(audit.scan_success);
    const scanFailed = toNumber(audit.scan_failed);
    const notScanned = toNumber(audit.not_scanned);
    const totalAudit = scanSuccess + scanFailed + notScanned;

    return {
      scanSuccess,
      scanFailed,
      notScanned,
      totalAudit,
      scanRate: formatPercent(scanSuccess, totalAudit),
      totalSoftware: toNumber(software.total_software),
      commercialSw: toNumber(software.commercial_software),
      nonCommercialSw: toNumber(software.non_commercial_software),
      prohibitedSw: toNumber(software.prohibited_software),
      licenseCompliance: toNumber(compliance.license_in_compliance),
      underLicensed: toNumber(compliance.under_licensed),
      overLicensed: toNumber(compliance.over_licensed),
      expiredLicense: toNumber(compliance.expired_license),
      osDistribution: Object.entries(os).map(([name, value]) => ({
        name,
        value: toNumber(value),
      })),
      warrantyCompliance: toNumber(warranty.warranty_in_compliance),
      expiredWarranty: toNumber(warranty.expired_warranty),
      unidentifiedWarranty: toNumber(warranty.unidentified),
    };
  }, [inventoryData]);
  const patchMetrics = useMemo(() => {
    if (!patchData) return null;

    const patch = patchData.patch_summary || {};
    const system = patchData.system_summary || {};
    const scan = patchData.patch_scan_summary || {};
    const severity = patchData.missing_patch_severity_summary || {};
    const vulnDb = patchData.vulnerability_db_summary || {};

    const totalSystems = system.total_systems || 0;
    const healthySystems = system.healthy_systems || 0;
    const healthRate = formatPercent(healthySystems, totalSystems);

    const scannedSystems = scan.scanned_systems || 0;
    const scanSuccessCount = scan.scan_success_count || 0;
    const scanRate = formatPercent(scanSuccessCount, totalSystems);

    return {
      installedPatches: patch.installed_patches || 0,
      applicablePatches: patch.applicable_patches || 0,
      missingPatches: patch.missing_patches || 0,
      newPatches: patch.new_patches || 0,
      patchReportTime: patch.patch_summary_report_generation_time,
      totalSystems,
      healthySystems,
      healthRate,
      highlyVulnerable: system.highly_vulnerable_systems || 0,
      moderatelyVulnerable: system.moderately_vulnerable_systems || 0,
      healthUnknown: system.health_unknown_systems || 0,
      systemReportTime: system.system_summary_report_generation_time,
      scannedSystems,
      scanSuccessCount,
      scanFailureCount: scan.scan_failure_count || 0,
      unscannedSystems: scan.unscanned_system_count || 0,
      scanRate,
      scanReportTime: scan.scan_summary_report_generation_time,
      criticalPatches: severity.critical_count || 0,
      importantPatches: severity.important_count || 0,
      moderatePatches: severity.moderate_count || 0,
      lowPatches: severity.low_count || 0,
      unratedPatches: severity.unrated_count || 0,
      totalMissingBySeverity: severity.total_count || 0,
      lastDbUpdate: vulnDb.last_db_update_time,
      lastDbStatus: vulnDb.last_db_update_status,
      nextDbUpdate: vulnDb.next_db_update_scheduled_time,
      dbUpdateInProgress: vulnDb.db_update_in_progress === "true",
    };
  }, [patchData]);
  const liveStatusChart = useMemo(() => {
    if (!somMetrics) return [];
    return [
      { name: "Live", value: somMetrics.live },
      { name: "Down", value: somMetrics.down },
      { name: "Unknown", value: somMetrics.unknown },
    ].filter((d) => d.value > 0);
  }, [somMetrics]);

  const installStatusChart = useMemo(() => {
    if (!somMetrics) return [];
    return [
      { name: "Installed", value: somMetrics.installed },
      { name: "Yet to Install", value: somMetrics.yetToInstall },
      { name: "Failed", value: somMetrics.installFailed },
      { name: "Uninstalled", value: somMetrics.uninstalled },
    ].filter((d) => d.value > 0);
  }, [somMetrics]);

  const lastContactChart = useMemo(() => {
    if (!somMetrics) return [];
    const lc = somMetrics.lastContact;
    return [
      { range: "≤3 days", value: lc.equal_3_day || 0 },
      { range: "4-7 days", value: lc["4_day_to_7_day"] || 0 },
      { range: "8-15 days", value: lc["8_day_to_15_day"] || 0 },
      { range: "16-30 days", value: lc["16_day_to_30_day"] || 0 },
      { range: ">30 days", value: lc.greater_30_day || 0 },
    ];
  }, [somMetrics]);

  const patchSeverityChart = useMemo(() => {
    if (!patchMetrics) return [];
    return [
      { severity: "Critical", count: patchMetrics.criticalPatches },
      { severity: "Important", count: patchMetrics.importantPatches },
      { severity: "Moderate", count: patchMetrics.moderatePatches },
      { severity: "Low", count: patchMetrics.lowPatches },
      { severity: "Unrated", count: patchMetrics.unratedPatches },
    ].filter((d) => d.count > 0);
  }, [patchMetrics]);

  const systemHealthChart = useMemo(() => {
    if (!patchMetrics) return [];
    return [
      { status: "Healthy", count: patchMetrics.healthySystems },
      { status: "Highly Vulnerable", count: patchMetrics.highlyVulnerable },
      { status: "Moderately Vulnerable", count: patchMetrics.moderatelyVulnerable },
      { status: "Unknown", count: patchMetrics.healthUnknown },
    ].filter((d) => d.count > 0);
  }, [patchMetrics]);

  const softwareComplianceChart = useMemo(() => {
    if (!inventoryMetrics) return [];
    return [
      { status: "In Compliance", count: inventoryMetrics.licenseCompliance },
      { status: "Under Licensed", count: inventoryMetrics.underLicensed },
      { status: "Over Licensed", count: inventoryMetrics.overLicensed },
      { status: "Expired", count: inventoryMetrics.expiredLicense },
    ];
  }, [inventoryMetrics]);
  const healthRadarData = useMemo(() => {
    if (!somMetrics || !patchMetrics || !inventoryMetrics) return [];
    return [
      {
        metric: "Agent Install",
        value: somMetrics.installCompliance,
        fullMark: 100,
      },
      {
        metric: "Patch Scan",
        value: patchMetrics.scanRate,
        fullMark: 100,
      },
      {
        metric: "System Health",
        value: patchMetrics.healthRate,
        fullMark: 100,
      },
      {
        metric: "Inventory Scan",
        value: inventoryMetrics.scanRate,
        fullMark: 100,
      },
      {
        metric: "Device Online",
        value: formatPercent(somMetrics.live, somMetrics.total),
        fullMark: 100,
      },
    ];
  }, [somMetrics, patchMetrics, inventoryMetrics]);
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Space direction="vertical" align="center" size="large">
          <Spin size="large" />
          <Text type="secondary">Loading dashboard data...</Text>
        </Space>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-6">
        <Alert
          message="Dashboard Error"
          description={`Unable to load dashboard: ${error}`}
          type="error"
          showIcon
        />
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {}
      <div className="mb-6">
        <Title level={3} className="!mb-1">
          Endpoint Central Dashboard
        </Title>
        <Text type="secondary">
          Comprehensive overview of managed endpoints, inventory, and patch management
        </Text>
      </div>

      {}
      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Space direction="vertical" size={2} className="w-full">
              <Text type="secondary" className="text-sm">
                <LaptopOutlined className="mr-2" />
                Total Managed Devices
              </Text>
              <Text className="text-2xl font-semibold">{somMetrics?.total || 0}</Text>
              <Text type="secondary" className="text-xs">
                {somMetrics?.installed || 0} agents installed
              </Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Space direction="vertical" size={2} className="w-full">
              <Text type="secondary" className="text-sm">
                <SafetyOutlined className="mr-2" />
                Agent Compliance
              </Text>
              <Text className="text-2xl font-semibold">{somMetrics?.installCompliance || 0}%</Text>
              <Progress
                percent={somMetrics?.installCompliance || 0}
                strokeColor={COLORS.success}
                showInfo={false}
                size="small"
              />
            </Space>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Space direction="vertical" size={2} className="w-full">
              <Text type="secondary" className="text-sm">
                <BugOutlined className="mr-2" />
                Missing Patches
              </Text>
              <Text className="text-2xl font-semibold">{patchMetrics?.missingPatches || 0}</Text>
              <Text type="secondary" className="text-xs">
                {patchMetrics?.criticalPatches || 0} critical patches
              </Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Space direction="vertical" size={2} className="w-full">
              <Text type="secondary" className="text-sm">
                <ApiOutlined className="mr-2" />
                Total Software
              </Text>
              <Text className="text-2xl font-semibold">{inventoryMetrics?.totalSoftware || 0}</Text>
              <Text type="secondary" className="text-xs">
                {inventoryMetrics?.prohibitedSw || 0} prohibited software
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>

      {}
      <Card className="mb-6" title="System Health Overview">
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12} lg={8}>
            <Card type="inner" title="Device Live Status" size="small">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={liveStatusChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {liveStatusChart.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </Col>
          <Col xs={24} md={24} lg={16}>
            <Card type="inner" title="Overall Health Score" size="small">
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart data={healthRadarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} />
                  <Radar
                    name="Health %"
                    dataKey="value"
                    stroke={COLORS.primary}
                    fill={COLORS.primary}
                    fillOpacity={0.5}
                  />
                  <Tooltip />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </Card>
          </Col>
        </Row>
      </Card>
      <Card>
        <Row gutter={[16, 16]}>
       <Col xs={24} md={12} lg={12}>
            <Card type="inner" title="Installation Status" size="small">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={installStatusChart} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip />
                  <Bar dataKey="value" fill={COLORS.primary} radius={[0, 4, 4, 0]}>
                    {installStatusChart.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </Col>
          <Col xs={24} md={12} lg={12}>
          <Card title="Remote Offices">
            {somRemoteOffices.length === 0 ? (
              <Text type="secondary">No remote office data.</Text>
            ) : (
              <div className="space-y-3">
                {somRemoteOffices.map((ro) => (
                  <div
                    key={ro.branch_office_id}
                    className="flex items-center justify-between border border-slate-100 rounded-md px-3 py-2"
                  >
                    <div>
                      <div className="font-medium">
                        {ro.branch_office_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        Customer: {ro.customer_name}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">
                        {ro.managed_computers} device(s)
                      </div>
                      <Tag color={ro.has_masteragent ? "green" : "default"}>
                        {ro.has_masteragent
                          ? "Master Agent Present"
                          : "No Master Agent"}
                      </Tag>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </Col>
             </Row>
          </Card>

      {}
      <Card
        className="mb-6"
        title={
          <Space>
            <SafetyOutlined />
            Patch Management
          </Space>
        }
        extra={
          <Text type="secondary" className="text-xs">
            Last DB update: {formatTime(patchMetrics?.lastDbUpdate)}
          </Text>
        }
      >
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={12} sm={6}>
            <Space direction="vertical" size={2}>
              <Text type="secondary" className="text-sm">Applicable Patches</Text>
              <Text className="text-xl font-semibold">{patchMetrics?.applicablePatches || 0}</Text>
            </Space>
          </Col>
          <Col xs={12} sm={6}>
            <Space direction="vertical" size={2}>
              <Text type="secondary" className="text-sm">Installed Patches</Text>
              <Text className="text-xl font-semibold">{patchMetrics?.installedPatches || 0}</Text>
            </Space>
          </Col>
          <Col xs={12} sm={6}>
            <Space direction="vertical" size={2}>
              <Text type="secondary" className="text-sm">Missing Patches</Text>
              <Text className="text-xl font-semibold">{patchMetrics?.missingPatches || 0}</Text>
            </Space>
          </Col>
          <Col xs={12} sm={6}>
            <Space direction="vertical" size={2}>
              <Text type="secondary" className="text-sm">Patch Scan Rate</Text>
              <Text className="text-xl font-semibold">{patchMetrics?.scanRate || 0}%</Text>
            </Space>
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Card type="inner" title="Missing Patches by Severity" size="small">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={patchSeverityChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="severity" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {patchSeverityChart.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </Col>

          <Col xs={24} md={12}>
            <Card type="inner" title="System Vulnerability Status" size="small">
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={systemHealthChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="status" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill={COLORS.primary} radius={[4, 4, 0, 0]}>
                    {systemHealthChart.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                  <Line type="monotone" dataKey="count" stroke={COLORS.danger} strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>
          </Col>
        </Row>
      </Card>

      {}
      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={24} lg={12}>
          <Card title="Agent Last Contact Health" className="h-full">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={lastContactChart}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill={COLORS.primary} radius={[4, 4, 0, 0]}>
                  {lastContactChart.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <Divider className="my-4" />
            <Space direction="vertical" className="w-full" size="small">
              {lastContactChart.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <Text className="text-sm">{item.range}</Text>
                  <Space size="small">
                    <Text className="text-sm font-medium">{item.value} devices</Text>
                    <Text type="secondary" className="text-xs">
                      ({formatPercent(item.value, somMetrics?.total)}%)
                    </Text>
                  </Space>
                </div>
              ))}
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Inventory & Software Compliance" className="h-full">
            <Row gutter={[16, 16]} className="mb-4">
              <Col span={12}>
                <Space direction="vertical" size={2}>
                  <Text type="secondary" className="text-sm">Scan Success Rate</Text>
                  <Text className="text-xl font-semibold">{inventoryMetrics?.scanRate || 0}%</Text>
                  <Text type="secondary" className="text-xs">
                    {inventoryMetrics?.scanSuccess}/{inventoryMetrics?.totalAudit} scanned
                  </Text>
                </Space>
              </Col>
              <Col span={12}>
                <Space direction="vertical" size={2}>
                  <Text type="secondary" className="text-sm">License Compliance</Text>
                  <Text className="text-xl font-semibold">{inventoryMetrics?.licenseCompliance || 0}</Text>
                  <Text type="secondary" className="text-xs">
                    of {inventoryMetrics?.totalSoftware} software
                  </Text>
                </Space>
              </Col>
            </Row>

            <Card type="inner" title="Software License Status" size="small">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={softwareComplianceChart} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="status" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill={COLORS.primary} radius={[4, 4, 0, 0]}>
                    {softwareComplianceChart.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </Card>
        </Col>
      </Row>

      {}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Operating System Distribution">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={inventoryMetrics?.osDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill={COLORS.primary} radius={[4, 4, 0, 0]}>
                  {(inventoryMetrics?.osDistribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Warranty & Software Insights">
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Space direction="vertical" size={2}>
                  <Text type="secondary" className="text-sm">Warranty Compliant</Text>
                  <Text className="text-xl font-semibold">{inventoryMetrics?.warrantyCompliance || 0}</Text>
                </Space>
              </Col>
              <Col span={12}>
                <Space direction="vertical" size={2}>
                  <Text type="secondary" className="text-sm">Expired Warranty</Text>
                  <Text className="text-xl font-semibold">{inventoryMetrics?.expiredWarranty || 0}</Text>
                </Space>
              </Col>
              <Col span={12}>
                <Space direction="vertical" size={2}>
                  <Text type="secondary" className="text-sm">Commercial SW</Text>
                  <Text className="text-xl font-semibold">{inventoryMetrics?.commercialSw || 0}</Text>
                </Space>
              </Col>
              <Col span={12}>
                <Space direction="vertical" size={2}>
                  <Text type="secondary" className="text-sm">Prohibited SW</Text>
                  <Text className="text-xl font-semibold">{inventoryMetrics?.prohibitedSw || 0}</Text>
                </Space>
              </Col>
            </Row>

            <Divider className="my-4" />

            <Space direction="vertical" className="w-full" size="small">
              <div className="flex justify-between">
                <Text className="text-sm">Non-commercial Software</Text>
                <Text className="text-sm font-medium">{inventoryMetrics?.nonCommercialSw || 0}</Text>
              </div>
              <div className="flex justify-between">
                <Text className="text-sm">Unidentified Warranty</Text>
                <Text className="text-sm font-medium">{inventoryMetrics?.unidentifiedWarranty || 0}</Text>
              </div>
              <div className="flex justify-between">
                <Text className="text-sm">Under Licensed</Text>
                <Text className="text-sm font-medium">{inventoryMetrics?.underLicensed || 0}</Text>
              </div>
              <div className="flex justify-between">
                <Text className="text-sm">Over Licensed</Text>
                <Text className="text-sm font-medium">{inventoryMetrics?.overLicensed || 0}</Text>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>

      {}
     
    </div>
  );
};

export default Dashboard;