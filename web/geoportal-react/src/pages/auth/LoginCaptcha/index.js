import React, { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { Card, Button, Form, Input, Row, Col, Alert, Spin } from "antd";
import { MailOutlined, LockOutlined } from "@ant-design/icons";
import { Helmet } from "react-helmet-async";
import Logo from "src/components/LogoSign";

import { Box, Container, Divider, Typography } from "@mui/material";
import { loginCaptcha } from "src/redux/actions/auth";
import { clearMessage } from "src/redux/actions/message";
import useForm from "src/hooks/useForm";
import swal from "sweetalert";

const App = () => {
  let navigate = useNavigate();
  //const location = useLocation();

  const SITE_KEY = process.env.REACT_APP_RECAPTCHA_SITE_KEY;

  // Create a new URLSearchParams object from the location.search string
  //const queryParams = new URLSearchParams(location.search);

  // Get the 'd' parameter value
  //const page = queryParams.get("page");

  const [loading, setLoading] = useState(false);
  const { isLoggedIn } = useSelector((state) => state.auth);
  const { message } = useSelector((state) => state.message);

  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(clearMessage());

    //console.log(SITE_KEY);
    const loadScriptByURL = (id, url, callback) => {
      const isScriptExist = document.getElementById(id);

      if (!isScriptExist) {
        var script = document.createElement("script");
        script.type = "text/javascript";
        script.src = url;
        script.id = id;
        script.onload = function () {
          if (callback) callback();
        };
        document.body.appendChild(script);
      }

      if (isScriptExist && callback) callback();
    };

    // load the script by passing the URL
    loadScriptByURL(
      "recaptcha-key",
      `https://www.google.com/recaptcha/api.js?render=${SITE_KEY}`,
      function () {
        console.log("Script loaded!");
      }
    );
  }, []);

  if (isLoggedIn) {
    return <Navigate to="/overview" />;
  }

  const onFinish = (values) => {
    setLoading(true);
    if (!loading) {
      window.grecaptcha.ready(() => {
        window.grecaptcha
          .execute(SITE_KEY, { action: "submit" })
          .then((token) => {
            dispatch(loginCaptcha(values.email, values.password, token))
              .then(() => {
                swal("Success", "success", "success", {
                  buttons: false,
                  timer: 2000,
                });
                window.setTimeout(() => {
                  //setSuccess(true);
                  setLoading(false);
                  //if (page) navigate(page);
                  //else
                  navigate("/overview");
                  //window.location.reload();
                }, 2000);
              })
              .catch(() => {
                setLoading(false);
              });
          });
      });
    }
  };

  return (
    <>
      <Helmet>
        <title>Auth - Login</title>
      </Helmet>
      <Row justify="center" align="middle" style={{ height: "100%" }}>
        <Col>
          <Logo />
          <br />
          <Card
            title="Masuk ke Sistem"
            style={{ width: 450, textAlign: "center" }}
          >
            <Form
              name="login_form"
              initialValues={{ remember: true }}
              onFinish={onFinish}
            >
              <Form.Item
                name="email"
                rules={[
                  { required: true, message: "Tolong masukkan email Anda!" },
                  {
                    type: "email",
                    message: "Format email tidak valid!",
                  },
                ]}
              >
                <Input
                  placeholder="Email"
                  prefix={<MailOutlined />}
                  size="large"
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[
                  { required: true, message: "Tolong masukkan password Anda!" },
                ]}
              >
                <Input.Password
                  placeholder="Password"
                  prefix={<LockOutlined />}
                  size="large"
                />
              </Form.Item>
              {!loading && message && (
                <Alert
                  message={message}
                  type="error"
                  showIcon
                  style={{ marginBottom: "16px" }}
                />
              )}
              <Form.Item>
                <Spin spinning={loading} delay={100}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    block
                    size="large"
                    shape="round"
                  >
                    Login
                  </Button>
                </Spin>
              </Form.Item>
            </Form>
            <Divider sx={{ my: 4 }}>
              <Typography sx={{ textTransform: 'none' }}>atau</Typography>
            </Divider>
            <center>
              <Button href={process.env.PUBLIC_URL + "/"} variant="outlined">
                Kembali ke Beranda
              </Button>
            </center>
          </Card>
        </Col>
      </Row>
    </>
  );
};
export default App;
