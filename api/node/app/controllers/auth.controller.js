require('dotenv').config();
const db = require("../models");
const config = require("../config/auth.config");
const { user: User, role: Role, refreshToken: RefreshToken } = db;

const Op = db.Sequelize.Op;
var jwt = require("jsonwebtoken");
var bcrypt = require("bcryptjs");

const crypto = require("crypto");
//const { v4: uuidv4 } = require("uuid");
const axios = require("axios");

const RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY;

const redis = require("../utils/redisClient");
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 2 * 60 * 60; // 2 hour in seconds

const getLoginAttemptsKey = (email) => `login_attempts:${email}`;
const { userInputPasswordCheck } = require("../utils/user_validation");

//function generateOTP() {
//  return crypto.randomInt(100000, 999999).toString();
//}

/*
exports.signup = (req, res) => {
  // Save User to Database
  User.create({
    username: req.body.username,
    email: req.body.email,
    password: bcrypt.hashSync(req.body.password, 8),
  })
    .then((user) => {
      if (req.body.roles) {
        Role.findAll({
          where: {
            name: {
              [Op.or]: req.body.roles,
            },
          },
        }).then((roles) => {
          user.setRoles(roles).then(() => {
            res.send({ message: "User was registered successfully!" });
          });
        });
      } else {
        // user role = 1
        user.setRoles([1]).then(() => {
          res.send({ message: "User was registered successfully!" });
        });
      }
    })
    .catch((err) => {
      res.status(500).send({ message: err.message });
    });
};
*/
exports.signin = (req, res) => {
  User.findOne({
    where: {
      username: req.body.username,
    },
  })
    .then(async (user) => {
      if (!user) {
        return res.status(404).send({ message: "User Not found." });
      }

      const passwordIsValid = bcrypt.compareSync(
        req.body.password,
        user.password
      );

      if (!passwordIsValid) {
        return res.status(401).send({
          accessToken: null,
          message: "Invalid Password!",
        });
      }

      const token = jwt.sign({ uuid: user.uuid }, config.secret, {
        expiresIn: config.jwtExpiration,
      });

      let refreshToken = await RefreshToken.createToken(user);

      let authorities = [];
      user.getRoles().then(async (roles) => {
        for (let i = 0; i < roles.length; i++) {
          authorities.push("ROLE_" + roles[i].name.toUpperCase());
        }
        if (authorities.length > 0) {
          if (authorities[0] == "ROLE_EKSTERNAL") {
            ekst = await user.getEksternals();
            reg = await db.eksternal.findByPk(ekst[0].id, {
              include: [
                {
                  model: db.kategoriEksternal,
                  as: "kategoriEksternal",
                  attributes: ["uuid", "name"],
                },
                {
                  model: db.region,
                  as: "regions",
                  attributes: ["id", "uuid", "kode", "name"],
                  through: {
                    attributes: [],
                  },
                },
              ],
              attributes: ["uuid", "name", "akronim"],
            });
            //khusus region pemerintah kab/kota
            if (ekst[0].kategoriEksternalId == 3) {
              res.status(200).send({
                uuid: user.uuid,
                username: user.username,
                email: user.email,
                roles: authorities,
                accessToken: token,
                eksternal: reg,
                refreshToken: refreshToken,
              });
            } else {
              res.status(200).send({
                uuid: user.uuid,
                username: user.username,
                email: user.email,
                roles: authorities,
                accessToken: token,
                refreshToken: refreshToken,
              });
            }
          } else {
            res.status(200).send({
              uuid: user.uuid,
              username: user.username,
              email: user.email,
              roles: authorities,
              accessToken: token,
              refreshToken: refreshToken,
            });
          }
        } else {
          return res.status(401).send({
            accessToken: null,
            message: "Role not found",
          });
        }
      });
    })
    .catch((err) => {
      res.status(500).send({ message: err.message });
    });
};

exports.signinCaptcha = async (req, res) => {
  //console.log("Request Origin:", req.headers.origin);
  const { email, password, token } = req.body;

  if (!token) {
    return res
      .status(400)
      .json({ success: false, message: "Token recaptcha not found" });
  }
  const loginAttemptsKey = getLoginAttemptsKey(email);
  try {
    const attempts = await redis.get(loginAttemptsKey); // Use the imported Redis client

    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      //return res.status(429).json({
      //  success: false,
      //  message:
      //    "Too many login attempts. Please wait for 2 hour and try again.",
      //});

      const ttl = await redis.ttl(loginAttemptsKey);

      return res.status(429).json({
        success: false,
        message: `Too many login attempts. Please wait for ${Math.ceil(
          ttl / 60
        )} minutes and try again.`,
      });
    }
    const verificationUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${RECAPTCHA_SECRET_KEY}&response=${token}`;
    const { data } = await axios.post(verificationUrl);

    if (!data.success) {
      return res
        .status(400)
        .json({ success: false, message: "reCAPTCHA verification failed" });
    }

    User.findOne({
      where: {
        email: req.body.email,
        //is_active: true,
      },
    })
      .then(async (user) => {
        if (!user) {
          return res.status(404).send({ message: "User is not found" });
        }
        let passwordIsValid = false;
        //console.log(passwordIsValid);
        if (user.password != "") {
          passwordIsValid = bcrypt.compareSync(
            req.body.password,
            user.password
          );
        } else {
          const cek = await User.update(
            {
              password: bcrypt.hashSync(req.body.password, 8),
            },
            {
              where: { uuid: user.uuid },
            }
          );
          if (cek == 1) {
            passwordIsValid = true;
          } else {
            passwordIsValid = false;
          }
        }
        //console.log(passwordIsValid);
        if (!passwordIsValid) {
          await redis.incr(loginAttemptsKey);
          await redis.expire(loginAttemptsKey, LOCK_TIME); // Set expiry for the key

          const remainingAttempts =
            MAX_LOGIN_ATTEMPTS - (await redis.get(loginAttemptsKey));
          return res.status(401).json({
            success: false,
            message: `Invalid credentials. You have ${remainingAttempts} more attempts left.`,
          });
          //return res.status(401).send({
          //  accessToken: null,
          //  message: "Invalid Password!",
          //});
        }
        await redis.del(loginAttemptsKey);

        const token = jwt.sign({ uuid: user.uuid }, config.secret, {
          expiresIn: config.jwtExpiration,
        });
        //console.log(token);
        let refreshToken = await RefreshToken.createToken(user);

        let authorities = [];
        user.getRoles().then(async (roles) => {
          for (let i = 0; i < roles.length; i++) {
            authorities.push("ROLE_" + roles[i].name.toUpperCase());
          }
          if (authorities.length > 0) {
            res.status(200).send({
              uuid: user.uuid,
              username: user.username,
              email: user.email,
              fullname: user.fullname,
              phone: user.phone,
              roles: authorities,
              accessToken: token,
              refreshToken: refreshToken,
            });
          } else {
            return res.status(401).send({
              accessToken: null,
              message: "Role not found",
            });
          }
        });
      })
      .catch((err) => {
        res.status(500).send({ message: err.message });
      });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.password = (req, res) => {
  const uuid = req.params.uuid;

  User.findOne({
    where: {
      uuid: uuid,
    },
  })
    .then(async (user) => {
      if (!user) {
        return res.status(404).send({ message: "User Not found." });
      } else {
        const passwordIsValid = bcrypt.compareSync(
          req.body.passwordOld,
          user.password
        );

        if (!passwordIsValid) {
          return res.status(401).send({
            message: "Wrong Old Password!",
          });
        }

        if (!userInputPasswordCheck(req.body.passwordNew)) {
          return res.status(404).send({
            message:
              "Password baru minimal 8 karakter dengan kombinasi huruf besar, kecil, angka, dan simbol.",
          });
        }

        if (req.body.passwordNew != req.body.passwordRepeat) {
          return res.status(401).send({
            message: "New Password and Repeat Password does not match!",
          });
        }

        User.update(
          {
            password: bcrypt.hashSync(req.body.passwordNew, 8),
          },
          {
            where: { uuid: uuid },
          }
        )
          .then((num) => {
            if (num == 1) {
              res.send({
                message: "User was updated successfully.",
              });
            } else {
              res.send({
                message: `Cannot update User with uuid=${uuid}. Maybe User was not found or req.body is empty!`,
              });
            }
          })
          .catch((err) => {
            res.status(500).send({
              message: "Error updating User with uuid=" + uuid,
            });
          });
      }
    })
    .catch((err) => {
      res.status(500).send({
        message: "Error retrieving User with uuid=" + uuid,
      });
    });
};

exports.refreshToken = async (req, res) => {
  const { refreshToken: requestToken } = req.body;

  if (requestToken == null) {
    return res.status(403).json({ message: "Refresh Token is required!" });
  }

  try {
    let refreshToken = await RefreshToken.findOne({
      where: { token: requestToken },
    });

    console.log(refreshToken);

    if (!refreshToken) {
      res.status(403).json({ message: "Refresh token is not in database!" });
      return;
    }

    if (RefreshToken.verifyExpiration(refreshToken)) {
      RefreshToken.destroy({ where: { id: refreshToken.id } });

      res.status(403).json({
        message: "Refresh token was expired. Please make a new signin request",
      });
      return;
    }

    const user = await refreshToken.getUser();
    let newAccessToken = jwt.sign({ id: user.id }, config.secret, {
      expiresIn: config.jwtExpiration,
    });

    return res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: refreshToken.token,
    });
  } catch (err) {
    return res.status(500).send({ message: err });
  }
};
