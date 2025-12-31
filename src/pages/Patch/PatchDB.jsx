import React, { useEffect, useState } from "react";
import {
  Card,
  Typography,
  Button,
  Tag,
  Spin,
  Descriptions,
  Alert,
  Space,
  Row,
  Col,
  message,
} from "antd";
import axios from "axios";
import { SoundTwoTone, ReloadOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;

const PatchDB = () => {
  const [dbStatus, setDbStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [lastCheckTime, setLastCheckTime] = useState(null);

  const [messageApi,contextHolder] = message.useMessage();

  const baseUrl = import.meta.env.VITE_BACKEND_URL;

  const fetchDbStatus = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${baseUrl}/patch/updatedbstatus`);
      setDbStatus(res.data?.message_response?.dbupdatestatus);
      setLastCheckTime(new Date());
    } catch (e) {
      console.error("Failed to fetch DB status:", e);
    } finally {
      setLoading(false);
    }
  };

  const updateDb = async () => {
    try {
      setUpdating(true);
      const res = await axios.post(`${baseUrl}/patch/updatedb`);
      const msg_status = res.data?.status;
      if(msg_status === "success"){
            messageApi.open({
        type: 'success',
        content: "DB Updated Successfully",
        });

      }
      else{
             messageApi.open({
            type: 'error',
            content: error,
            });
      }
      setTimeout(fetchDbStatus, 3000);
    } catch (e) {
      console.error("Update DB error:", e);
    } finally {
      setUpdating(false);
    }
  };

  const formatTime = (ms) => {
    if (!ms || ms <= 0) return "--";
    try {
      return new Date(Number(ms)).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return "--";
    }
  };

  useEffect(() => {
    fetchDbStatus();
    const interval = setInterval(fetchDbStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !dbStatus) {
    return (
      <div className="space-y-4">
        <div>
          <Title level={3} className="!mb-0">Patch Database</Title>
          <Text type="secondary">Monitor and manage patch database updates</Text>
        </div>
        <Card >
          <div className="flex items-center justify-center h-64">
            <Spin />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-0">Patch Database</Title>
        <Text type="secondary">
          Monitor and manage patch database updates
        </Text>
      </div>
        {contextHolder}
      <Card style={{ width: 'calc(100vw - 18rem)' }}>
        {}
        <Row gutter={[16, 16]} className="mb-6 pb-4 border-b border-gray-200">
          <Col xs={24}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-xl font-semibold text-gray-900">Update Vulnerability DB</div>
              <Space>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={fetchDbStatus}
                  size="small"
                  loading={loading}
                >
                  Refresh
                </Button>
                <Button
                  type="primary"
                  icon={<SoundTwoTone />}
                  onClick={updateDb}
                  size="small"
                  loading={updating}
                >
                  Update Now
                </Button>
              </Space>
            </div>
          </Col>
        </Row>

        {}
        <div>
          <Text className="block text-lg font-semibold text-gray-900 mb-4">
            Vulnerability DB Update Details
          </Text>

          <Descriptions column={1} size="small" className="mb-4">
            <Descriptions.Item label="Last Successful Vulnerability DB Update">
              {formatTime(dbStatus?.last_db_update_time)}
            </Descriptions.Item>
            <Descriptions.Item label="Last Vulnerability DB Update Result">
              <Tag color={dbStatus?.last_db_update_status === "Success" ? "green" : "red"}>
                {dbStatus?.last_db_update_status || "--"}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Next Scheduled Vulnerability DB Update">
              {formatTime(dbStatus?.next_db_update_scheduled_time)}
            </Descriptions.Item>
          </Descriptions>
        </div>

        <Row gutter={[16, 16]} className="mt-6 pt-4 border-t border-gray-200">
          <Col xs={24}>
            <Text type="secondary" className="text-xs">
              Last checked: {lastCheckTime?.toLocaleTimeString() || "--"}
            </Text>
          </Col>
        </Row>

        {dbStatus?.is_auto_db_update_disabled && (
          <Alert
            message="Auto-update Disabled"
            description="Patch database updates will not run automatically. Use 'Update Now' to sync manually."
            type="warning"
            showIcon
            className="mt-4"
          />
        )}
      </Card>
    </div>
  );
};

export default PatchDB;