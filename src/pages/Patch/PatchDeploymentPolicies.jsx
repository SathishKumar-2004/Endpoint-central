import React, { useEffect, useState } from "react";
import {
  Card,
  Typography,
  Table,
  Tag,
  Spin,
  Descriptions,
  Tabs,
  Row,
  Col,
  Divider,
} from "antd";
import axios from "axios";

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const PatchDeploymentPolicies = () => {
  const [policies, setPolicies] = useState([]);
  const [total, setTotal] = useState(0);
  const [healthPolicy, setHealthPolicy] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const baseUrl = import.meta.env.VITE_BACKEND_URL;
        const policiesRes = await axios.get(`${baseUrl}/patch/deploymentpolicies`, {
          params: { page },
        });
        const policiesMsg = policiesRes.data?.message_response;
        setPolicies(policiesMsg?.deploymentpolicies.reverse() || []);
        setTotal(policiesMsg?.total || 0);
        const healthRes = await axios.get(`${baseUrl}/patch/healthpolicy`);
        setHealthPolicy(healthRes.data?.message_response?.healthpolicy);
      } catch (e) {
        console.error(e);
        setError(e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [page]);

  const handleTableChange = (pagination) => {
    const { current } = pagination;
    setPage(current);
  };

  const policyColumns = [
    {
      title: "Policy Name",
      dataIndex: "template_name",
      key: "name",
      width: 200,
      render: (text, record) => (
        <div>
          <div className="font-medium">{text}</div>
          <div className="text-xs text-slate-500">
            ID: {record.template_id}
          </div>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "is_template_alive",
      key: "status",
      width: 100,
      render: (alive) => (
        <Tag color={alive ? "green" : "red"}>{alive ? "Active" : "Inactive"}</Tag>
      ),
    },
    {
      title: "Default",
      dataIndex: "set_as_default",
      key: "default",
      width: 100,
      render: (isDefault) => (
        <Tag color={isDefault ? "blue" : "default"}>
          {isDefault ? "Default" : "Custom"}
        </Tag>
      ),
    },
    {
      title: "Created By",
      dataIndex: "first_name",
      key: "creator",
      width: 120,
      render: (text) => text || "--",
    },
    {
      title: "Created",
      dataIndex: "creation_time",
      key: "created",
      width: 160,
      render: (time) => (
        <span className="text-xs text-slate-700">
          {time ? new Date(time).toLocaleString() : "--"}
        </span>
      ),
    },
    {
      title: "Modified",
      dataIndex: "modified_time",
      key: "modified",
      width: 200,
      render: (time, record) => (
        <span className="text-xs text-slate-700">
          {time ? new Date(time).toLocaleString() : "--"} by{" "}
          {record.modifieduser?.first_name || "--"}
        </span>
      ),
    },
  ];

  const getSeverityColor = (count) => {
    if (count >= 10) return "red";
    if (count >= 5) return "orange";
    if (count >= 1) return "blue";
    return "green";
  };

  const HealthThresholdCard = ({ title, data }) => (
    <Card size="small" className="w-full">
      <div className="font-medium mb-3 text-slate-800">{title}</div>
      <Row gutter={[12, 12]} wrap={false}>
        <Col span={6}>
          <div className="text-center p-2">
            <div className="text-2xl font-bold text-red-600">
              {data?.critical || 0}
            </div>
            <div className="text-xs text-slate-600 uppercase tracking-wider">Critical</div>
          </div>
        </Col>
        <Col span={6}>
          <div className="text-center p-2">
            <div className={`text-2xl font-bold ${getSeverityColor(data?.important)}`}>
              {data?.important || 0}
            </div>
            <div className="text-xs text-slate-600 uppercase tracking-wider">Important</div>
          </div>
        </Col>
        <Col span={6}>
          <div className="text-center p-2">
            <div className={`text-2xl font-bold ${getSeverityColor(data?.moderate)}`}>
              {data?.moderate || 0}
            </div>
            <div className="text-xs text-slate-600 uppercase tracking-wider">Moderate</div>
          </div>
        </Col>
        <Col span={6}>
          <div className="text-center p-2">
            <div className={`text-2xl font-bold ${getSeverityColor(data?.low)}`}>
              {data?.low || 0}
            </div>
            <div className="text-xs text-slate-600 uppercase tracking-wider">Low</div>
          </div>
        </Col>
      </Row>
    </Card>
  );

  const AdvancedSettingsCard = ({ settings }) => (
    <Card size="small" className="w-full">
      <div className="font-medium mb-3 text-slate-800">Advanced Settings</div>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="flex items-center space-x-2">
          <Tag color={settings?.exclude_tp_apps ? "green" : "default"} size="small">
            {settings?.exclude_tp_apps ? "✔️" : "❌"}
          </Tag>
          <span>Exclude TP Apps</span>
        </div>
        <div className="flex items-center space-x-2">
          <Tag color={settings?.ignoreBIOSApplications ? "green" : "default"} size="small">
            {settings?.ignoreBIOSApplications ? "✔️" : "❌"}
          </Tag>
          <span>Ignore BIOS Apps</span>
        </div>
        <div className="flex items-center space-x-2">
          <Tag color={settings?.consider_only_approved ? "green" : "default"} size="small">
            {settings?.consider_only_approved ? "✔️" : "❌"}
          </Tag>
          <span>Approved Only</span>
        </div>
        <div className="flex items-center space-x-2">
          <Tag color="blue" size="small">
            {settings?.excludePatchForLast || 0}
          </Tag>
          <span>Exclude Last X Patches</span>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <Title level={3} className="!mb-0">Policies</Title>
        <Text type="secondary">
          Patch deployment policies and system health policy configuration
        </Text>
      </div>

      <Card>
        {loading ? (
          <div className="flex h-96 items-center justify-center">
            <Spin />
          </div>
        ) : error ? (
          <Text type="secondary">Failed to load policies</Text>
        ) : (
          <Tabs defaultActiveKey="1" size="small">
            <TabPane tab={`Deployment Policies (${total})`} key="1">
              <div className="w-full overflow-x-auto">
                <Table
                  rowKey="template_id"
                  columns={policyColumns}
                  dataSource={policies}
                  pagination={{
                    current: page,
                    pageSize: 25,
                    total,
                    showSizeChanger: false,
                    showTotal: (total) => `Total ${total} policies`,
                  }}
                  size="small"
                  scroll={{ x: 900 }}
                  onChange={handleTableChange}
                />
              </div>
            </TabPane>
            <TabPane tab="System Health Policy" key="2">
              {!healthPolicy ? (
                <div className="text-center py-12">
                  <Text type="secondary" className="text-lg">
                    No health policy configured
                  </Text>
                </div>
              ) : (
                <div className="space-y-4">
                  <Divider orientation="left">Vulnerability Thresholds</Divider>
                  <Row gutter={[16, 16]}>
                    <Col xs={24} lg={12}>
                      <HealthThresholdCard
                        title="Vulnerable Threshold"
                        data={healthPolicy.vulnerable}
                      />
                    </Col>
                    <Col xs={24} lg={12}>
                      <HealthThresholdCard
                        title="Highly Vulnerable Threshold"
                        data={healthPolicy.highly_vulnerable}
                      />
                    </Col>
                  </Row>

                  <Divider orientation="left">Advanced Configuration</Divider>
                  <AdvancedSettingsCard settings={healthPolicy.advanced_settings} />
                </div>
              )}
            </TabPane>
          </Tabs>
        )}
      </Card>
    </div>
  );
};

export default PatchDeploymentPolicies;