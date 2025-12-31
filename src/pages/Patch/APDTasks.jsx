import React, { useState, useEffect, useContext } from "react";
import {
  Card, Table, Tag, Typography, Space, Button, Modal, Form,
  Input, Select, Switch, Row, Col, message, Tooltip,
  Statistic, Divider, Steps, Alert, Progress
} from "antd";
import {
  PlusOutlined, DeleteOutlined, PauseCircleOutlined,
  PlayCircleOutlined, ReloadOutlined, ClockCircleOutlined,
  CheckCircleOutlined, WarningOutlined, InfoCircleOutlined,
  RocketOutlined, SettingOutlined, BellOutlined, DatabaseOutlined
} from "@ant-design/icons";
import axios from "axios";
import { SidebarContext } from "../../components/layouts/AppLayout";

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { Step } = Steps;

const formatTime = (ms) => {
  if (!ms || ms <= 0) return "--";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return "--";
  }
};

const collectionStatusMap = {
  2: { label: "Active", color: "green" },
  5: { label: "Suspended", color: "orange" },
  4: { label: "Completed", color: "blue" },
  0: { label: "Inactive", color: "default" }
};

const APDTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [policies,setPolicies] = useState([]);

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({});

  const [createForm] = Form.useForm();
  const { collapsed } = useContext(SidebarContext);
  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchTasks = async (pageNo = 1) => {
    try {
      setLoading(true);
      const res = await axios.get(`${baseUrl}/patch/apdTaskListdetails`, {
        params: { page: pageNo}
      });
      const policies = await axios.get(`${baseUrl}/patch/deploymentpolicies`);
      const policyMsg = policies.data?.message_response;
      const msg = res.data?.message_response;
      setTasks(msg?.apdtasklistdetails || []);
      setPolicies(policyMsg?.deploymentpolicies.reverse() || [])
      setTotal(msg?.total || 0);
      setPage(msg?.page || pageNo);
    } catch (err) {
      console.error("Error fetching APD tasks:", err);
      message.error("Failed to load APD tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks(1);
  }, []);

  const handleNextStep = async () => {
    try {
      const values = await createForm.validateFields();
      setFormData(prev => ({ ...prev, ...values }));
      setCurrentStep(currentStep + 1);
    } catch (error) {
      console.error("Validation failed:", error);
    }
  };

  const handlePreviousStep = () => {
    const values = createForm.getFieldsValue();
    setFormData(prev => ({ ...prev, ...values }));
    setCurrentStep(currentStep - 1);
  };

  const handleCreateTask = async () => {
    try {
      const values = await createForm.validateFields();
      const allData = { ...formData, ...values };

      const payload = {
        settings: {
          taskName: allData.taskName,
          description: allData.description || "",
          platform: allData.platform,
          security_update: allData.security_update ? "true" : "false",
          non_security_update: allData.non_security_update ? "true" : "false",
          thirdparty_update: allData.thirdparty_update ? "true" : "false",
          definition_update: allData.definition_update ? "true" : "false",
          servicepack_update: allData.servicepack_update ? "true" : "false",
          featurepack_update: allData.featurepack_update ? "true" : "false",
          rollups: allData.rollups ? "true" : "false",
          optional_updates: allData.optional_updates ? "true" : "false",
          templateName: allData.templateName,
          target_type: allData.target_type,
          target_list: allData.target_list,
          failure_notify_enable: allData.failure_notify_enable ? "true" : "false",
          report_notify_enable: allData.report_notify_enable ? "true" : "false",
          email: allData.email || ""
        }
      };

      await axios.post(`${baseUrl}/patch/createAPDTask`, payload);
      message.success("APD task created successfully");
      handleCloseCreateModal();
      fetchTasks(1);
    } catch (err) {
      console.error("Error creating APD task:", err);
      message.error(err.response?.data?.message || "Failed to create APD task");
    }
  };

  const handleSuspendTask = async (taskName) => {
    try {
      await axios.post(`${baseUrl}/patch/suspendAPDTask?taskname=${taskName}`);
      message.success("APD task suspended successfully");
      fetchTasks(page);
    } catch (err) {
      console.error("Error suspending APD task:", err);
      message.error("Failed to suspend APD task");
    }
  };

  const handleResumeTask = async (taskName) => {
    try {
      await axios.post(`${baseUrl}/patch/resumeAPDTask?taskname=${taskName}`);
      message.success("APD task resumed successfully");
      fetchTasks(page);
    } catch (err) {
      console.error("Error resuming APD task:", err);
      message.error("Failed to resume APD task");
    }
  };

  const handleDeleteTask = (taskName) => {
    Modal.confirm({
      title: "Delete APD Task",
      content: `Are you sure you want to delete task "${taskName}"?`,
      okText: "Delete",
      okType: "danger",
      onOk: async () => {
        try {
          await axios.post(`${baseUrl}/patch/deleteAPDTask?taskname=${taskName}`);
          message.success("APD task deleted successfully");
          fetchTasks(page);
        } catch (err) {
          console.error("Error deleting APD task:", err);
          message.error("Failed to delete APD task");
        }
      }
    });
  };

  const columns = [
    {
      title: "Task Name",
      dataIndex: "task_name",
      key: "task_name",
      width: 200,
      render: (name) => <Text strong className="text-sm">{name}</Text>
    },
    {
      title: "Platform",
      dataIndex: "os_platform_name",
      key: "platform",
      width: 100,
      render: (platform) => <Tag color="blue">{platform}</Tag>
    },
    {
      title: "Status",
      dataIndex: "collection_status",
      key: "status",
      width: 110,
      render: (status) => {
        const info = collectionStatusMap[status] || collectionStatusMap[0];
        return <Tag color={info.color}>{info.label}</Tag>;
      }
    },
    {
      title: "Targets",
      dataIndex: "total_target",
      key: "targets",
      width: 80,
      render: (count) => <Text className="text-xs">{count || 0}</Text>
    },
    {
      title: "Created By",
      dataIndex: "first_name",
      key: "creator",
      width: 100,
      render: (name) => <Text className="text-xs">{name}</Text>
    },
    {
      title: "Created",
      dataIndex: "task_creation_time",
      key: "created",
      width: 150,
      render: (time) => <Text className="text-xs">{formatTime(time)}</Text>
    },
    {
      title: "Last Modified",
      dataIndex: "task_modified_time",
      key: "modified",
      width: 150,
      render: (time) => <Text className="text-xs">{formatTime(time)}</Text>
    },
    {
      title: "Actions",
      key: "actions",
      width: 150,
      fixed: "right",
      render: (_, record) => (
        <Space size="small">
          {record.collection_status !== "5" ? (
            <Tooltip title="Suspend">
              <Button
                type="text"
                size="small"
                icon={<PauseCircleOutlined />}
                onClick={() => handleSuspendTask(record.task_name)}
              />
            </Tooltip>
          ) : (
            <Tooltip title="Resume">
              <Button
                type="text"
                size="small"
                icon={<PlayCircleOutlined />}
                onClick={() => handleResumeTask(record.task_name)}
              />
            </Tooltip>
          )}
          <Tooltip title="Delete">
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDeleteTask(record.task_name)}
            />
          </Tooltip>
        </Space>
      )
    }
  ];

  const activeTasks = tasks.filter(t => t.collection_status === "2").length;
  const suspendedTasks = tasks.filter(t => t.collection_status === "5").length;
  const stepDescriptions = [
    { icon: <InfoCircleOutlined />, text: "Provide basic information about your APD task" },
    { icon: <DatabaseOutlined />, text: "Select which types of patches to include" },
    { icon: <SettingOutlined />, text: "Configure deployment settings and targets" },
    { icon: <BellOutlined />, text: "Set up notification preferences" }
  ];

  const renderStepContent = () => {
    const platform = createForm.getFieldValue("platform") || formData.platform;
    const selectedUpdates = [
      formData.security_update && "Security",
      formData.non_security_update && "Non-Security",
      formData.thirdparty_update && "Third-Party",
      formData.definition_update && "Definition",
      formData.servicepack_update && "Service Pack",
      formData.featurepack_update && "Feature Pack",
      formData.rollups && "Rollups",
      formData.optional_updates && "Optional"
    ].filter(Boolean);

    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-4">
            <Alert
              message="Task Information"
              description="Create a descriptive name and select the platform for your automatic patch deployment."
              type="info"
              icon={<InfoCircleOutlined />}
              showIcon
              className="mb-4"
            />
            <Form.Item
              name="taskName"
              label={<Text strong>Task Name</Text>}
              rules={[{ required: true, message: "Please enter task name" }]}
              tooltip="A unique identifier for this APD task"
            >
              <Input
                placeholder="e.g., Windows Security Updates - Production"
                size="large"
                prefix={<RocketOutlined className="text-gray-400" />}
              />
            </Form.Item>
            <Form.Item
              name="description"
              label={<Text strong>Description</Text>}
              rules={[{ required: true, message: "Please enter task description" }]}
              tooltip="Explain the purpose of this deployment task"
            >
              <TextArea
                rows={4}
                placeholder="Describe what this task will do and which systems it targets"
                showCount
                maxLength={500}
              />
            </Form.Item>
            <Form.Item
              name="platform"
              label={<Text strong>Platform</Text>}
              rules={[{ required: true, message: "Please select platform" }]}
              tooltip="Choose the operating system platform for patch deployment"
            >
              <Select placeholder="Select platform" size="large">
                <Option value="Windows">
                  <Space>
                    <span>Windows</span>
                  </Space>
                </Option>
                <Option value="Linux">
                  <Space>
                    <span>Linux</span>
                  </Space>
                </Option>
              </Select>
            </Form.Item>
          </div>
        );

      case 1:
        return (
          <div className="space-y-4">
            <Alert
              message="Update Type Selection"
              description={`Select which update types to include in this deployment. At least one update type must be selected.`}
              type="info"
              icon={<DatabaseOutlined />}
              showIcon
              className="mb-4"
            />

            {selectedUpdates.length > 0 && (
              <Alert
                message={`Selected: ${selectedUpdates.join(", ")}`}
                type="success"
                showIcon
                className="mb-4"
              />
            )}

            <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center justify-between p-3 bg-white rounded border">
                <div>
                  <Text strong>Security Updates</Text>
                  <div className="text-xs text-gray-500">Critical security patches and fixes</div>
                </div>
                <Form.Item name="security_update" valuePropName="checked" noStyle>
                  <Switch />
                </Form.Item>
              </div>

              {(platform === "Windows" || platform === "Mac") && (
                <div className="flex items-center justify-between p-3 bg-white rounded border">
                  <div>
                    <Text strong>Non-Security Updates</Text>
                    <div className="text-xs text-gray-500">Feature improvements and bug fixes</div>
                  </div>
                  <Form.Item name="non_security_update" valuePropName="checked" noStyle>
                    <Switch />
                  </Form.Item>
                </div>
              )}

              <div className="flex items-center justify-between p-3 bg-white rounded border">
                <div>
                  <Text strong>Third-Party Updates</Text>
                  <div className="text-xs text-gray-500">Updates for installed third-party software</div>
                </div>
                <Form.Item name="thirdparty_update" valuePropName="checked" noStyle>
                  <Switch />
                </Form.Item>
              </div>

              {platform === "Windows" && (
                <>
                  <div className="flex items-center justify-between p-3 bg-white rounded border">
                    <div>
                      <Text strong>Definition Updates</Text>
                      <div className="text-xs text-gray-500">Antivirus and security definitions</div>
                    </div>
                    <Form.Item name="definition_update" valuePropName="checked" noStyle>
                      <Switch />
                    </Form.Item>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white rounded border">
                    <div>
                      <Text strong>Service Pack Updates</Text>
                      <div className="text-xs text-gray-500">Major system service packs</div>
                    </div>
                    <Form.Item name="servicepack_update" valuePropName="checked" noStyle>
                      <Switch />
                    </Form.Item>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white rounded border">
                    <div>
                      <Text strong>Feature Pack Updates</Text>
                      <div className="text-xs text-gray-500">Additional system features</div>
                    </div>
                    <Form.Item name="featurepack_update" valuePropName="checked" noStyle>
                      <Switch />
                    </Form.Item>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white rounded border">
                    <div>
                      <Text strong>Rollups</Text>
                      <div className="text-xs text-gray-500">Cumulative update packages</div>
                    </div>
                    <Form.Item name="rollups" valuePropName="checked" noStyle>
                      <Switch />
                    </Form.Item>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between p-3 bg-white rounded border">
                <div>
                  <Text strong>Optional Updates</Text>
                  <div className="text-xs text-gray-500">Non-critical optional patches</div>
                </div>
                <Form.Item name="optional_updates" valuePropName="checked" noStyle>
                  <Switch />
                </Form.Item>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <Alert
              message="Deployment Configuration"
              description="Configure when and where patches will be deployed."
              type="info"
              icon={<SettingOutlined />}
              showIcon
              className="mb-4"
            />
            <Form.Item
              name="templateName"
              label={<Text strong>Deployment Template</Text>}
              rules={[{ required: true, message: "Please select template" }]}
              tooltip="Choose how the deployment should be scheduled"
            >
              <Select placeholder="Select deployment strategy" size="large">
                {policies.map((policy)=>(
                      <Option value={policy.template_name}>
                  <div>
                    <div className="font-medium">{policy.template_name}</div>
                    <div className="text-xs text-gray-500">{policy.first_name}</div>
                  </div>
                </Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item
              name="target_type"
              label={<Text strong>Target Type</Text>}
              rules={[{ required: true, message: "Please select target type" }]}
              tooltip="Select the scope of systems to target"
            >
              <Select placeholder="Select target scope" size="large">
                <Option value="REMOTE_OFFICE">Remote Office</Option>
              </Select>
            </Form.Item>
            <Form.Item
              name="target_list"
              label={<Text strong>Target Selection</Text>}
              rules={[{ required: true, message: "Please select target" }]}
              tooltip="Choose specific targets for deployment"
            >
              <Select placeholder="Select specific targets" size="large">
                <Option value="Local Office">Local Office</Option>
              </Select>
            </Form.Item>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <Alert
              message="Notification Settings"
              description="Configure email notifications for deployment status and failures."
              type="info"
              icon={<BellOutlined />}
              showIcon
              className="mb-4"
            />

            <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center justify-between p-3 bg-white rounded border">
                <div>
                  <Text strong>Failure Notifications</Text>
                  <div className="text-xs text-gray-500">Get notified when deployment fails</div>
                </div>
                <Form.Item name="failure_notify_enable" valuePropName="checked" noStyle>
                  <Switch />
                </Form.Item>
              </div>

              <div className="flex items-center justify-between p-3 bg-white rounded border">
                <div>
                  <Text strong>Report Notifications</Text>
                  <div className="text-xs text-gray-500">Receive deployment completion reports</div>
                </div>
                <Form.Item name="report_notify_enable" valuePropName="checked" noStyle>
                  <Switch />
                </Form.Item>
              </div>
            </div>

            <Form.Item
              name="email"
              label={<Text strong>Notification Email</Text>}
              tooltip="Email address to receive deployment notifications"
            >
              <Input
                placeholder="admin@example.com"
                type="email"
                size="large"
                prefix={<BellOutlined className="text-gray-400" />}
              />
            </Form.Item>

            <Divider />

            {}
            <Alert
              message="Task Summary"
              description={
                <div className="space-y-2 mt-2">
                  <div><Text strong>Task:</Text> {formData.taskName || "Not set"}</div>
                  <div><Text strong>Platform:</Text> {formData.platform || "Not set"}</div>
                  <div><Text strong>Target:</Text> {formData.target_list || "Not set"}</div>
                  <div><Text strong>Updates:</Text> {selectedUpdates.join(", ") || "None selected"}</div>
                </div>
              }
              type="success"
              showIcon
            />
          </div>
        );

      default:
        return null;
    }
  };

  const handleCloseCreateModal = () => {
    setCreateModalVisible(false);
    createForm.resetFields();
    setCurrentStep(0);
    setFormData({});
  };

  const progressPercent = ((currentStep + 1) / 4) * 100;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Title level={3} className="!mb-0">Automatic Patch Deployment Tasks</Title>
          <Text type="secondary">
            Manage automated patch deployment schedules and configurations
          </Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchTasks(page)}>
            Refresh
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setCreateModalVisible(true)}
          >
            Create APD Task
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Total Tasks</Text>}
              value={total}
              prefix={<ClockCircleOutlined className="text-blue-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Active Tasks</Text>}
              value={activeTasks}
              prefix={<CheckCircleOutlined className="text-green-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600, color: "#10b981" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8} lg={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={<Text className="text-xs text-slate-600">Suspended Tasks</Text>}
              value={suspendedTasks}
              prefix={<WarningOutlined className="text-orange-500" />}
              valueStyle={{ fontSize: "1.5rem", fontWeight: 600, color: "#f97316" }}
            />
          </Card>
        </Col>
      </Row>

      <Card style={collapsed ? { width: 'calc(100vw - 8rem)' } : { width: 'calc(100vw - 19rem)' }}>
        <div className="w-full overflow-x-auto">
          <Table
            rowKey="task_id"
            loading={loading}
            columns={columns}
            dataSource={tasks}
            pagination={{
              current: page,
              pageSize: 25,
              showTotal: (total) => `Total ${total} tasks`,
              total,
              showSizeChanger: false,
            }}
            size="small"
            scroll={{ x: 1100 }}
            onChange={(pagination) => {
              setPage(pagination.current);
              fetchTasks(pagination.current);
            }}
          />
        </div>
      </Card>

      <Modal
        title={
          <div>
            <div className="text-lg font-semibold">Create APD Task</div>
            <Text type="secondary" className="text-sm">
              {stepDescriptions[currentStep].text}
            </Text>
          </div>
        }
        open={createModalVisible}
        onCancel={handleCloseCreateModal}
        width={750}
        footer={null}
      >
        <div className="mb-4">
          <Progress
            percent={progressPercent}
            strokeColor="#1890ff"
            showInfo={false}
            className="mb-2"
          />
        </div>

        <Steps current={currentStep} size="small" className="mb-6">
          <Step title="Basic" icon={<InfoCircleOutlined />} />
          <Step title="Updates" icon={<DatabaseOutlined />} />
          <Step title="Deployment" icon={<SettingOutlined />} />
          <Step title="Notifications" icon={<BellOutlined />} />
        </Steps>

        <Form
          form={createForm}
          layout="vertical"
          initialValues={{
            ...formData,
            security_update: formData.security_update || false,
            thirdparty_update: formData.thirdparty_update || false,
            failure_notify_enable: formData.failure_notify_enable || false,
            report_notify_enable: formData.report_notify_enable || false
          }}
        >
          {renderStepContent()}

          <Divider />

          <div className="flex justify-between items-center">
            <Button
              onClick={handlePreviousStep}
              disabled={currentStep === 0}
              size="large"
            >
              Previous
            </Button>

            <Text type="secondary" className="text-xs">
              Step {currentStep + 1} of 4
            </Text>

            {currentStep < 3 ? (
              <Button type="primary" onClick={handleNextStep} size="large">
                Next Step
              </Button>
            ) : (
              <Button
                type="primary"
                onClick={handleCreateTask}
                icon={<CheckCircleOutlined />}
                size="large"
              >
                Create Task
              </Button>
            )}
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default APDTasks;