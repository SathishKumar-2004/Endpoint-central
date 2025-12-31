import React, { useEffect, useState, useCallback, useContext } from "react";
import {
  Card, Typography, Row, Col, Select, Table, Tag, Input, Spin,
  Descriptions, Collapse, Space, message, Modal
} from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;
const { Panel } = Collapse;

const severityMap = {
  "Low": { color: "blue" },
  "Moderate": { color: "orange" },
  "Important": { color: "volcano" },
  "Critical": { color: "red" },
  "Info": { color: "cyan" },
};

const statusMap = { "open": { label: "Open", color: "red" }, "fixed": { label: "Fixed", color: "green" } };
const gpoMap = { "applied": { label: "Applied", color: "green" }, "not applied": { label: "Not Applied", color: "orange" } };

const MisconfiguredSystems = () => {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ misconfigId: "", misconfigStatus: "all", globalGpo: "all" });
  const [misconfigDetails, setMisconfigDetails] = useState({});
  const [detailModal, setDetailModal] = useState({
    open: false,
    loading: false,
    misconfigId: null,
    detail: null,
  });

  const {collapsed} = useContext(SidebarContext);

  const navigate = useNavigate();
  const baseUrl = import.meta.env.VITE_BACKEND_URL;
  const fetchMisconfigDetail = useCallback(async (misconfigId) => {
    if (misconfigDetails[misconfigId]) return misconfigDetails[misconfigId];

    try {
      const params = { misconfigid: misconfigId };
      const res = await axios.get(`${baseUrl}/threats/misconfigurations`, { params });
      const detail = res.data?.message_response?.systemmisconfigurations?.[0];
      if (detail) {
        setMisconfigDetails(prev => ({ ...prev, [misconfigId]: detail }));
      }
      return detail;
    } catch (e) {
      console.error("Misconfig detail fetch error:", e);
      message.error("Failed to load misconfiguration detail");
      return null;
    }
  }, [misconfigDetails, baseUrl]);
  const fetchComputerDetail = useCallback(async (resourceId) => {
    try {
      const res = await axios.get(`${baseUrl}/inventory/computerdetails?resid=${resourceId}`);
      const summary = res.data?.message_response?.compdetailssummary;
      return {
        name: summary?.computer_summary?.computer_name || resourceId,
        ip: summary?.computer_network_adapter_summary?.[0]?.ip_address?.split(',')[0] || "--",
        domain: summary?.computer_summary?.domain_name || "--",
        os: summary?.computer_os_summary?.os_name || "--"
      };
    } catch (e) {
      console.error("Computer detail fetch error:", e);
      return { name: resourceId, ip: "--", domain: "--", os: "--" };
    }
  }, [baseUrl]);

  const fetchData = async (pageNo = 1) => {
    try {
      setLoading(true);
      const params = {
        page: pageNo,
        misconfigid: filters.misconfigId || undefined,
        misconfig_status: filters.misconfigStatus === "all" ? undefined : filters.misconfigStatus,
        global_gpo: filters.globalGpo === "all" ? undefined : filters.globalGpo,
      };

      const res = await axios.get(`${baseUrl}/threats/misconfiguredsystems`, { params });
      const systems = res.data?.message_response?.systemreport || [];
      const enrichedSystems = await Promise.all(
        systems.map(async (system) => {
          const computerInfo = await fetchComputerDetail(system.resource_id);
          return { ...system, ...computerInfo };
        })
      );

      setData(enrichedSystems);
      setTotal(Number(res.data?.metadata?.totalRecords || 0));
      setPage(Number(res.data?.metadata?.page || pageNo));
    } catch (e) {
      console.error("Fetch misconfigured systems error:", e);
      message.error("Failed to load systems");
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };
  const handleOpenDetail = async (misconfigId) => {
    setDetailModal(prev => ({
      ...prev,
      open: true,
      loading: true,
      misconfigId,
      detail: misconfigDetails[misconfigId] || null,
    }));

    const detail = await fetchMisconfigDetail(misconfigId);
    setDetailModal(prev => ({
      ...prev,
      loading: false,
      detail: detail || null,
    }));
  };

  useEffect(() => {
    fetchData(1);
  }, []);

  useEffect(() => {
    setPage(1);
    fetchData(1);
  }, [filters]);

  const handleTableChange = (pagination) => {
    setPage(pagination.current);
    fetchData(pagination.current);
  };

  const columns = [
    {
      title: "Computer",
      key: "computer",
      width: 280,
      render: (_, record) => (
        <a
          onClick={() => navigate(`/inventory/computers/${record.resource_id}`)}
          className="font-medium text-sm hover:text-blue-600 block"
        >
          <div>{record.name}</div>
          <div className="text-xs text-slate-500">{record.ip}</div>
          <div className="text-xs text-slate-500">{record.domain}</div>
        </a>
      ),
    },
    {
      title: "Total Misconfigs",
      key: "total_misconfigs",
      width: 140,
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
      title: "GPO Status",
      key: "gpo",
      width: 120,
      render: (_, record) => {
        const notApplied = record.systemmisconfigurations?.filter(m => m.global_gpo === "not applied") || [];
        return <Tag color={notApplied.length > 0 ? "orange" : "green"}>
          {notApplied.length > 0 ? `${notApplied.length} Not Applied` : "All Applied"}
        </Tag>;
      },
    },
    {
      title: "Last Updated",
      key: "updated",
      width: 140,
      render: (_, record) => {
        const latest = record.systemmisconfigurations?.reduce((max, m) =>
          Number(m.updated_time) > max ? Number(m.updated_time) : max, 0
        );
        return <span className="text-xs">{formatTime(latest)}</span>;
      },
    },
  ];
  const expandedRowRender = (record) => {
    const misconfigs = record.systemmisconfigurations || [];

    return (
      <Collapse ghost size="small" className="mt-2">
        {misconfigs.map((misconfig) => (
          <Panel
            header={
              <div className="flex items-center gap-3 w-full">
                {}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenDetail(misconfig.misconfigid);
                  }}
                  className="font-mono text-sm px-3 py-1 rounded border border-blue-300 bg-blue-50 hover:bg-blue-100 hover:border-blue-500 hover:text-blue-700 font-medium transition-all"
                >
                  #{misconfig.misconfigid}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="text-xs text-slate-500">
                    Status:
                    <Tag size="small" color={statusMap[misconfig.misconfig_status]?.color || "default"}>
                      {statusMap[misconfig.misconfig_status]?.label || misconfig.misconfig_status}
                    </Tag>
                  </div>
                </div>

                <Tag size="small" color={misconfig.global_gpo === "applied" ? "green" : "orange"}>
                  {misconfig.global_gpo}
                </Tag>
              </div>
            }
            key={misconfig.misconfigid}
          >
            <Descriptions size="small" column={2} className="p-2">
              <Descriptions.Item label="Misconfig ID">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenDetail(misconfig.misconfigid);
                  }}
                  className="font-mono text-blue-600 hover:text-blue-800 underline"
                >
                  #{misconfig.misconfigid}
                </button>
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusMap[misconfig.misconfig_status]?.color || "default"}>
                  {statusMap[misconfig.misconfig_status]?.label || misconfig.misconfig_status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Global GPO">
                {misconfig.global_gpo}
              </Descriptions.Item>
              <Descriptions.Item label="Updated">
                {formatTime(misconfig.updated_time)}
              </Descriptions.Item>
            </Descriptions>
          </Panel>
        ))}
      </Collapse>
    );
  };

  const formatTime = (ms) => {
    if (!ms || ms <= 0) return "--";
    try { return new Date(Number(ms)).toLocaleString(); } catch { return "--"; }
  };

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">Misconfigured Systems</Title>
        <Text type="secondary">
          Systems with security misconfigurations. Click any <strong>#Misconfig ID</strong> for full details.
        </Text>
      </div>

      <Card style={collapsed?{ width: 'calc(100vw - 8rem)' }:{ width: 'calc(100vw - 19rem)' }}>
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} md={6}>
            <Text className="block text-xs text-slate-500 mb-1">Misconfig ID</Text>
            <Input
              value={filters.misconfigId}
              onChange={(e) => setFilters(prev => ({ ...prev, misconfigId: e.target.value }))}
              size="small" placeholder="Filter by ID" allowClear
            />
          </Col>
          <Col xs={24} md={5}>
            <Text className="block text-xs text-slate-500 mb-1">Status</Text>
            <Select
              value={filters.misconfigStatus}
              onChange={(v) => setFilters(p => ({...p, misconfigStatus: v}))}
              size="small"
              style={{width: "100%"}}
            >
              <Option value="all">All</Option>
              <Option value="open">Open</Option>
              <Option value="fixed">Fixed</Option>
            </Select>
          </Col>
          <Col xs={24} md={5}>
            <Text className="block text-xs text-slate-500 mb-1">GPO Status</Text>
            <Select
              value={filters.globalGpo}
              onChange={(v) => setFilters(p => ({...p, globalGpo: v}))}
              size="small"
              style={{width: "100%"}}
            >
              <Option value="all">All</Option>
              <Option value="applied">Applied</Option>
              <Option value="not applied">Not Applied</Option>
            </Select>
          </Col>
        </Row>

        <div className="w-full overflow-x-auto">
          <Table
            rowKey="resource_id"
            loading={loading}
            columns={columns}
            dataSource={data}
            expandable={{
              expandedRowRender,
              rowExpandable: r => (r.systemmisconfigurations?.length || 0) > 0
            }}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: t => `Total ${t.toLocaleString()} systems`,
              total,
              showSizeChanger: false
            }}
            size="small"
            scroll={{ x: 'max-content' }}
            onChange={handleTableChange}
          />
        </div>
      </Card>

      {}
      <Modal
        title={`Misconfiguration #${detailModal.misconfigId}`}
        open={detailModal.open}
        onCancel={() => setDetailModal({ open: false, loading: false, misconfigId: null, detail: null })}
        footer={null}
        width={800}
      >
        {detailModal.loading ? (
          <div className="flex items-center justify-center py-12">
            <Spin size="large" />
            <span className="ml-3">Loading misconfiguration details...</span>
          </div>
        ) : !detailModal.detail ? (
          <div className="py-8 text-center">
            <Text type="secondary">No details available for this misconfiguration.</Text>
          </div>
        ) : (
          <Descriptions column={1} size="small" bordered className="mt-2">
            <Descriptions.Item label="Name">
              <div className="font-medium">{detailModal.detail.misconfig_name}</div>
            </Descriptions.Item>
            <Descriptions.Item label="Severity">
              <Tag color={severityMap[detailModal.detail.severity]?.color || "default"}>
                {detailModal.detail.severity}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Platform">
              <Tag color="blue">{detailModal.detail.os_platform}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Category">
              {detailModal.detail.category}
            </Descriptions.Item>
            <Descriptions.Item label="Fix Availability">
              <Tag color={detailModal.detail.fix_availability === "available" ? "green" : "red"}>
                {detailModal.detail.fix_availability}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Solution">
              <span className="text-sm">{detailModal.detail.solution}</span>
            </Descriptions.Item>
            <Descriptions.Item label="Reboot Required">
              {detailModal.detail.reboot_required}
            </Descriptions.Item>
            <Descriptions.Item label="Undo Supported">
              <Tag color={detailModal.detail.undo_supported ? "green" : "default"}>
                {String(detailModal.detail.undo_supported)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Potential Impact">
              <Tag color={detailModal.detail.potential_impact ? "orange" : "green"}>
                {String(detailModal.detail.potential_impact)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Description">
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                {detailModal.detail.description}
              </div>
            </Descriptions.Item>
            <Descriptions.Item label="Post Deployment Issues">
              <div className="whitespace-pre-wrap text-sm text-slate-600">
                {detailModal.detail.post_deployment_issues}
              </div>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default MisconfiguredSystems;