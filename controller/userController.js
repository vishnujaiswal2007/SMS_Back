import dotenv from "dotenv";
dotenv.config();
var URL = process.env.Data_URL;

// import {createRequire} from 'module';
// var require = createRequire(import.meta.url);

import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import transporter from "../config/emailconfig.js";
import * as XLSX from "xlsx";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { type } from "os";

class userController {
  static userRegistration = async (req, res) => {
    var myobj = req.body;
    // Create a new client and connect to MongoDB
    const client = new MongoClient(URL);
    run();
    async function run() {
      try {
        // Connect or create the database and access its collection/table
        const database = client.db("SMS_login");
        const check = await database.collection("users").findOne({
          email: myobj.email,
        });

        if (check) {
          res.status(201).send({
            status: "failed",
            message: "Existing user! This email is already registered",
          });
        } else {
          if (
            myobj.fname &&
            myobj.lname &&
            myobj.email &&
            myobj.password &&
            myobj.repassword
          ) {
            if (myobj.password === myobj.repassword) {
              const salt = await bcrypt.genSalt(10);
              myobj.password = await bcrypt.hash(myobj.password, salt);
              myobj.repassword = await bcrypt.hash(myobj.repassword, salt);

              const { repassword, ...rest } = myobj;
              const remain = { ...rest };

              var result = await database.collection("users").insertOne(remain);

              var Insertid = JSON.stringify(result.insertedId);
              var verify = JSON.stringify(result.acknowledged);

              if (verify == "true") {
                res.status(200).send({
                  status: "sucess",
                  message:
                    "Data Saved Sucessfully: Your email is your User Name",
                });
              } else {
                res.status(201).send({
                  status: "failed",
                  message: "Data is not saved!!",
                });
              }
            } else {
              res.status(201).send({
                status: "failed",
                message: "Password and Confinrmation of Password must be same",
              });
            }
          } else {
            res.status(201).send({
              status: "failed",
              message: "All Fields are required.",
            });
          }
        }
        await client.close();
      } catch (error) {
        console.log("Error in Data base Connection is ", error);
      }
    }
  };

  static login = async (req, res) => {
    const client = new MongoClient(URL);
    const database = client.db("SMS_login");
    var myobj = req.body;
    myobj.username = myobj.username.toLowerCase();
    if (myobj.username === "" || myobj.password === "") {
      res.status(200).send({
        status: "sucess",
        message: "Credentails should be filled properly",
      });
    } else {
      var check = await database.collection("users").findOne({
        email: myobj.username,
      });

      if (check) {
        var isMatch = await bcrypt.compare(myobj.password, check.password);

        if (check && isMatch) {
          //Generation of User token
          const token = jwt.sign(
            {
              userID: check._id,
            },
            process.env.JWT_SECRET_KEY,
            {
              expiresIn: "1d",
            },
          );
          // res.cookie('jwt', token)
          // res.set('Authorization', 'Bearer '+ token);
          res.status(200).send({
            status: "sucess",
            message: "Swagat hai",
            token: token,
          });

          //    return res.status(200).json({token:token}).send({
          //         'status': 'sucess',
          //         'message': 'Swagat hai',
          //     })
        } else {
          res.status(201).send({
            status: "failed",
            message: "Please check your Credentials. Thanks!!",
          });
        }
      } else {
        res.status(201).send({
          status: "failed",
          message: "Please check your Credentials. Thanks!!",
        });
      }
    }
    // res.status(200).send({'status':'sucess', 'message': myobj })
  };

  static changepassword = async (req, res) => {
    const myobj = req.body;
    if (myobj.oPass !== null) {
      var isMatch = await bcrypt.compare(myobj.oPass, req.user.password);
      if (isMatch) {
        const salt = await bcrypt.genSalt(10);
        const NewHashPassword = await bcrypt.hash(myobj.npass, salt);
        const client = new MongoClient(URL);
        await client.connect();
        const database = client.db("SMS_login");
        const collection = database.collection("users");
        await collection.findOneAndUpdate(
          { _id: new ObjectId(req.user._id) },
          { $set: { password: NewHashPassword } },
        );

        res.status(200).send({
          status: "sucess",
          message: "Password is updated",
        });
      } else {
        res.status(201).send({
          status: "Failes",
          message: "Existing password and current password does not match",
        });
      }
    } else {
      res.status(201).send({
        status: "Failed",
        message: "Old Password Should not be null",
      });
    }
  };

  static getdetails = async (req, res) => {
    const myobj = req.body;
    const client = new MongoClient(URL);
    await client.connect();
    const database = client.db(myobj.COURSE);
    const query = {
      YR: myobj.yr,
      EN: myobj.EN,
      PDF: "PDF",
    };
    const data = await database.collection(myobj.DB_CL).findOne(query);
    res.status(200).send({
      status: "sucess",
      message: "details will get you soon",
      data: data,
    });
  };

  static getsem = async (req, res) => {
    const client = new MongoClient(URL);
    if (req.body?.TYPE === "NEP") {
      const database = client.db("NEP");
      var data = await database
        .collection("CourseDetails")
        .find({ PRG_CODE: req.body.PRG })
        .toArray();
    } else {
      const database = client.db("COURSES");
      var data = await database
        .collection("COURSE_DETAILS")
        .find(
          { PRG_CODE: req.body.PRG },
          { projection: { sem: 1, DB_CL: 1, COURSE: 1 } },
        )
        .toArray(function (err, result) {
          if (err) throw err;
          return result;
        });
    }
    res.status(200).send({
      status: "sucess",
      data,
    });
  };

  static attendance = async (req, res) => {
    const client = new MongoClient(URL);
    const database = client.db("SMS_login");
    const alldata = await database
      .collection("attend")
      .find({})
      .toArray(function (err, result) {
        if (err) throw err;
        return result;
      });
    // console.log("Sara Data hai :", alldata)
    res.status(200).send({
      status: "sucess",
      alldata,
    });
  };

  static resetpass = async (req, res) => {
    const myobj = req.body;
    if (myobj.email) {
      const client = new MongoClient(URL);
      const database = client.db("SMS_login");
      const data = await database
        .collection("users")
        .findOne({ email: myobj.email });

      if (data) {
        const secret = data._id + process.env.JWT_SECRET_KEY;
        const token = jwt.sign({ userID: data._id }, secret, {
          expiresIn: "15m",
        });
        const link = `http://192.168.1.55:4000/reset/${data._id}/${token}`;
        //Send Email
        let info = await transporter.sendMail({
          from: "vishnujaiswal.2007@gmail.com",
          to: "vishnujaiswal.2007@gmail.com",
          subject: "DACC, UoA: Password Reset Link",
          html: `<a href=${link}>Click Here</a> to Reset your password`,
        });
        res.send({
          status: "sucess",
          message:
            "Your password reset link has been send to your REGISTERED email. Thanks..",
        });
      } else {
        res.send({
          status: "Failed",
          message: "Email is Unregistered",
        });
      }

      client.close();
    } else {
      res.status(201).send({
        status: "Failed",
        message: "Enter a Valid Registered Email-Id..eg (xyz@example.com)",
      });
    }
  };

  static reset = async (req, res) => {
    // console.log("Params are", req.params)
    // console.log("Body are", req.body)
    const client = new MongoClient(URL);
    const database = client.db("SMS_login");
    const user = await database
      .collection("users")
      .findOne({ _id: new ObjectId(req.params.id) });
    const secret = user._id + process.env.JWT_SECRET_KEY;
    try {
      const myobj = req.body;
      jwt.verify(req.params.token, secret);
      if (myobj.npass && myobj.cnfpass) {
        if (myobj.npass === myobj.cnfpass) {
          const salt = await bcrypt.genSalt(10);
          const newpass = await bcrypt.hash(myobj.npass, salt);
          await database
            .collection("users")
            .findOneAndUpdate(
              { _id: new ObjectId(user._id) },
              { $set: { password: newpass } },
            );
          res.send({
            status: "Sucess",
            message: "Your Password RESET Successfully",
          });
        } else {
          res.send({
            status: "Failed",
            message: "New and Confirm Password should be same",
          });
        }
      } else {
        res.send({
          status: "Failed",
          message: "All Fields are required",
        });
      }
    } catch (error) {
      console.log(error);
      res.send({
        status: "Failed",
        message: "Session Expired....",
      });
    }
  };

  static getcourse = async (req, res) => {
    // console.log("CR", req.params.CR)
    // console.log("Type", req.params.type)
    const client = new MongoClient(URL);
    if (req.params.type === "NEP") {
      const database = client.db("NEP");
      const data = await database
        .collection("CourseName")
        .find({ COURSE: req.params.CR })
        .toArray(function (err, result) {
          if (err) throw err;
          return result;
        });

      res.send({
        status: "sucess",
        message: "UG Courses",
        data,
      });
    } else {
      const database = client.db("COURSES");
      const data = await database
        .collection("COURSES")
        .find({ COURSE: req.params.CR, TYPE: req.params.type })
        .toArray(function (err, result) {
          if (err) throw err;
          return result;
        });
      res.send({
        status: "sucess",
        message: "Got It",
        data,
      });
    }
  };

  static getPapers = async (req, res) => {
    const myobj = req.body;
    const client = new MongoClient(URL);
    const database = client.db("NepUG");

    const students = await database
      .collection(myobj.DB_CL + "_RESULT")
      .find({
        Session: myobj.session,
        $or: [
          { MajorDiscipline1: myobj.discp },
          { MajorDiscipline2: myobj.discp },
          { MinorDiscipline: myobj.discp },
        ],
      })
      .toArray();

    let allMajorPapers = [];
    let allMinorPapers = [];

    for (const stu of students) {
      if (stu.MajorDiscipline1 === myobj.discp) {
        if (stu.MajorDiscipline1Paper1Obtained === "") {
          allMajorPapers.push(stu.MajorDiscipline1Paper1);
        }
        if (stu.MajorDiscipline1Paper2Obtained === "") {
          allMajorPapers.push(stu.MajorDiscipline1Paper2);
        }
        if (stu.MajorDiscipline1Paper3Obtained === "") {
          allMajorPapers.push(stu.MajorDiscipline1Paper3);
        }
      } else if (stu.MajorDiscipline2 === myobj.discp) {
        if (stu.MajorDiscipline2Paper1Obtained === "") {
          allMajorPapers.push(stu.MajorDiscipline2Paper1);
        }
        if (stu.MajorDiscipline2Paper2Obtained === "") {
          allMajorPapers.push(stu.MajorDiscipline2Paper2);
        }
        if (stu.MajorDiscipline2Paper3Obtained === "") {
          allMajorPapers.push(stu.MajorDiscipline2Paper3);
        }
      } else if (stu.MinorDiscipline === myobj.discp) {
        if (stu.MinorDisciplinePaperObtained === "")
          allMinorPapers.push(stu.MinorDisciplinePaper);
      }
    }

    // Remove duplicates
    const uniqueMajorPapers = [...new Set(allMajorPapers)];
    const uniqueMinorPapers = [...new Set(allMinorPapers)];

    //  console.log("Papers are", uniquePapers);

    if (myobj.MajMin === "Major") {
      res.send({
        status: "sucess",
        message: "OK",
        data: uniqueMajorPapers,
      });
    } else if (myobj.MajMin === "Minor") {
      res.send({
        status: "sucess",
        message: "OK",
        data: uniqueMinorPapers,
      });
    } else {
      res.send({
        status: "sucess",
        message: "OK",
        data: { uniqueMajorPapers, uniqueMinorPapers },
      });
    }
  };

  static getDiscipline = async (req, res) => {
    const myobj = req.body;

    // console.log("Body", myobj)

    const client = new MongoClient(URL);
    const database = client.db("NepUG");
    const students = await database
      .collection(myobj.DB_CL + "_RESULT")
      .find({ Session: myobj.session })
      .toArray();

    // console.log("Discipline", students [3]);

    let allMajorDiscipline = [];
    let allMajorPracticalDiscipline = [];
    let allMinorDiscipline = [];
    let allMinorPracticalDiscipline = [];

    // let allMajorPapers = [];
    // let allMinorPapers = [];

    for (const stu of students) {
      //Major Discipline 1
      if (stu.MajorDiscipline1) allMajorDiscipline.push(stu.MajorDiscipline1);

      //Major Without Practical Discipline 1
      if (stu.MajorDiscipline1 && stu.descipline1MajorPracticalMax !== "")
        allMajorPracticalDiscipline.push(stu.MajorDiscipline1);

      //Major Discipline 2
      if (stu.MajorDiscipline1) allMajorDiscipline.push(stu.MajorDiscipline2);

      //Major  Without Practical Discipline 2
      if (stu.MajorDiscipline2 && stu.descipline2MajorPracticalMax !== "")
        allMajorPracticalDiscipline.push(stu.MajorDiscipline2);

      //Minor  Without Practical Discipline
      if (stu.MinorDiscipline) allMinorDiscipline.push(stu.MinorDiscipline);

      //Minor  Without Practical Discipline
      if (stu.MinorDiscipline && stu.MinorDisciplinePracticalMax !== "")
        allMinorPracticalDiscipline.push(stu.MinorDiscipline);
    }

    // Remove duplicates
    const uniqueMajorDisciplines = [...new Set(allMajorDiscipline)];
    const uniqueMinorDisciplines = [...new Set(allMinorDiscipline)];
    const uniqueMajorPracticalDiscipline = [
      ...new Set(allMajorPracticalDiscipline),
    ];
    const uniqueMinorPracticalDiscipline = [
      ...new Set(allMinorPracticalDiscipline),
    ];

    if (myobj.MajMin === "Major" && myobj.EndInt === "Practical") {
      res.send({
        status: "sucess1",
        message: "OK",
        data: uniqueMajorPracticalDiscipline,
      });
    } else if (myobj.MajMin === "Major") {
      res.send({
        status: "sucess2",
        message: "OK",
        data: uniqueMajorDisciplines,
      });
    } else if (myobj.MajMin === "Minor" && myobj.EndInt === "Practical") {
      res.send({
        status: "sucess3",
        message: "OK",
        data: uniqueMinorPracticalDiscipline,
      });
    } else if (myobj.MajMin === "Minor") {
      res.send({
        status: "sucess4",
        message: "OK",
        data: uniqueMinorDisciplines,
      });
    } else {
      res.send({
        status: "sucess5",
        message: "OK",
        data: { uniqueMajorDisciplines, uniqueMinorDisciplines },
      });
    }
  };

  static getVerify = async (req, res) => {
    const myobj = req.body;
    try {
      const client = new MongoClient(URL);
      const database = client.db("UG");
      const qury = {
        YR: myobj.yr,
        EN: myobj.enrol,
        RN: myobj.rol,
        GT: myobj.gt,
        NM: myobj.cNm,
        GN: myobj.fNm,
        MN: myobj.mNm,
        PDF: "PDF",
      };
      const vdata = await database.collection(`${myobj.DB_CL}`).findOne(qury);
      if (vdata === null) {
        res.send({
          status: "Failed",
          message: "Data not found",
        });
      } else {
        res.status(200).send({
          status: "Sucess",
          message: "Data Verified",
          vdata,
        });
      }
    } catch (error) {
      console.log("The error from catch", error);
    }
  };

  static getDesig = async (req, res) => {
    const client = new MongoClient(URL);
    const database = client.db("SMS_login");
    const data = await database
      .collection("Designation")
      .find({ grp: req.body.grp })
      .toArray(function (err, result) {
        if (err) throw err;
        return result;
      });
    res.status(200).send({
      status: "Sucess",
      data,
    });
  };

  static updateRecord = async (req, res) => {
    try {
      // console.log("Data for Update", req.body.EN)
      const CC = req.body.CC;
      const lastPart = CC.split(" ").pop(); // => "I"
      const romanToInt = (roman) => {
        const map = { I: 1, II: 2, III: 3 };
        return map[roman] || null;
      };
      // console.log(romanToInt(lastPart)); // Output: I
      const client = new MongoClient(URL);
      const database = client.db("COURSES");
      const program = await database
        .collection("COURSES")
        .findOne({ PRG_CODE: req.body.PRG_CODE });
      const PRG = program.DB_CL + romanToInt(lastPart);
      const database1 = client.db(program.COURSE);
      const candidate = database1.collection(PRG);
      await candidate.updateOne(
        { EN: req.body.EN, PDF: "PDF" },
        { $set: { PDF: "---" } },
      );
      // new data without _id
      const dataToInsert = { ...req.body };
      delete dataToInsert._id;

      // Insert the new data as a new document
      const ack = await candidate.insertOne(dataToInsert);
      // console.log("The Acknowledge is ", ack)

      if (ack.acknowledged === true) {
        res.status(200).send({
          status: "Sucess",
          message: "Profile Updated Succesfully",
        });
      } else {
        res.status(200).send({
          status: "Failed",
          message: "Unable to update profile",
        });
      }
    } catch (error) {
      console.log("Data for Update Error", error);
      res.status(200).send({
        status: "Failes",
        message: "Contact System Manager",
      });
    }
  };

  static CbcsUgProfile = async (req, res) => {
    try {
      console.log("File size (bytes):", req.file);

      res.status(200).send({
        status: "Sucess",
        message: "All is well",
      });
    } catch (error) {
      res.status(200).send({
        status: "Failes",
        message: "Their is some PRB",
      });
    }
  };

  static GenerateRollNumberNEP = async (req, res) => {
    try {
      // getting year
      const date = new Date();
      const year = date.getFullYear().toString().slice(-2);

      // getting Course Code and Unit
      const client = new MongoClient(URL);
      const database = client.db("CODE");
      const courseCode = await database
        .collection("PRGCODE")
        .findOne({ CPRG: req.body.PRG });
      const unit = await database
        .collection("UNITCODE")
        .findOne({ Unit_Name: req.body.unit });
      await client.close();

      // semester
      const semester = JSON.parse(req.body.sem);

      const romanToNumber = {
        I: 1,
        II: 2,
        III: 3,
        IV: 4,
        V: 5,
        VI: 6,
        VII: 7,
        VIII: 8,
        IX: 9,
        X: "X",
      };
      const roman = [semester.sem];
      const result = roman.map((r) => romanToNumber[r]);

      // Roll Number Prefix
      const PreRN = year + unit.NEP_CODE + courseCode.PRG_CODE + result[0];

      //get starting number
      database = client.db("ROLL_LIMIT");
      // const sRN = database.collection()

      // console.log("Unit Data ", unit)
      // console.log("Course Code", courseCode)
      // console.log("Request body", req.body)

      // const fileBuffer = req.file.buffer
      // const workbook = XLSX.read(fileBuffer, {type: "buffer"})
      // const sheetName = workbook.SheetNames[0]
      // const sheet = workbook.Sheets[sheetName]
      // const data = XLSX.utils.sheet_to_json(sheet);

      // console.log("Excel data loaded:", data.length, "rows");

      // -----------------------------
      // LGIC To Generate ROLL-NUMBER
      // -----------------------------
      //take the year number eg. 2025=> 25
      // const lastOfYear = String(year).slice(2);

      // -----------------------------
      // HELPER FUNCTION – GENERATE NEXT CE
      // -----------------------------
      // function generateNextCE(currentCE) {
      //   const yearPart = currentCE.slice(2, 4);
      //   let numberPart = parseInt(currentCE.slice(4));
      //   numberPart++;
      //   return `CE${yearPart}${String(numberPart).padStart(6, "0")}`;
      // }

      // -----------------------------
      // FETCH LAST CE SAFELY
      // -----------------------------
      // const CeDB = client.db("CENUMBER");
      // const lastRow = await CeDB.collection(`CE${lastOfYear}`)
      //   .find({})
      //   .sort({ _id: -1 })
      //   .limit(1)
      //   .toArray();

      // let currentCE;

      // if (lastRow.length > 0) {
      //   let lastCE = String(lastRow[0]._id).trim();

      //   const validCEPattern = /^CE\d{8}$/;

      //   if (validCEPattern.test(lastCE)) {
      //     let nextNum = parseInt(lastCE.slice(4)) + 1;
      //     currentCE = `CE${lastOfYear}${String(nextNum).padStart(6, "0")}`;
      //   } else {
      //     console.log("INVALID CE FOUND IN DB:", lastCE);
      //     console.log("Resetting and starting fresh.");
      //     currentCE = `CE${lastOfYear}000001`;
      //   }
      // } else {
      //   currentCE = `CE${lastOfYear}000001`;
      // }
      // GENERATE NEXT CE FOR NEXT ROW
      // currentCE = generateNextCE(currentCE);

      // -----------------------------
      // SAVE LAST CE USED IN DB
      // -----------------------------
      // await CeDB.collection(`CE${lastOfYear}`).insertOne({
      //   _id: currentCE,
      //   createdAt: formattedDate,
      // });

      res.status(200).send({
        status: "Sucess",
        message: "All is well",
      });
    } catch (error) {
      res.status(200).send({
        status: "Failes",
        message: "Their is some PRB",
      });
    }
  };

  //===========================================
  //========NEP UG ADMISSION======================
  //===========================================

  static AdmissionNepUG = async (req, res) => {
    const myobj = req.body;
    let client;

    try {
      client = new MongoClient(URL);
      await client.connect();

      // -----------------------------
      // BASIC DATE INFO
      // -----------------------------
      const date = new Date();
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      const formattedDate = `${day}/${month}/${year}`;
      // const lastOfYear = String(year).slice(2);
      // const nextofYear = parseInt(lastOfYear) + 1;

      const PRG_CODE = req.body.PRG;

      // -----------------------------
      // READ EXCEL
      // -----------------------------
      const fileBuffer = req.file.buffer;
      const workbook = XLSX.read(fileBuffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(sheet);

      let wrongRows = [];
      let recordsToInsert = [];

      // -----------------------------
      // PROCESS EACH ROW
      // -----------------------------
      let program;

      // -----------------------------
      // FOR BCOM
      // -----------------------------

      const CoursesDB = client.db("COURSES");
      const CodeDB = client.db("CODE");
      const discipline = client.db("NEP");
      const paper = client.db("NEP");

      if (PRG_CODE === "PRE008") {
        for (const row of data) {
          //--------------
          //Discipline
          //-----------
          const disciplineMajor1 = await discipline
            .collection("Discipline")
            .findOne({ Number_Code: row.sb11 });
          const disciplineMajor2 = await discipline
            .collection("Discipline")
            .findOne({ Number_Code: row.sb12 });
          const disciplineMajor3 = await discipline
            .collection("Discipline")
            .findOne({ Number_Code: row.sb13 });
          const disciplineMinor = await discipline
            .collection("Discipline")
            .findOne({ Number_Code: row.sb14 });

          //-------------------
          //Discipline Paper marks details
          //--------------------
          const disciplineMajor1Details = await discipline
            .collection("DiciplineDetails")
            .findOne({ DISCIPLINE: disciplineMajor1?.DISCIPLINE });
          const disciplineMajor2Details = await discipline
            .collection("DiciplineDetails")
            .findOne({ DISCIPLINE: disciplineMajor2?.DISCIPLINE });
          const disciplineMajor3Details = await discipline
            .collection("DiciplineDetails")
            .findOne({ DISCIPLINE: disciplineMajor3?.DISCIPLINE });
          const disciplineMinorDetails = await discipline
            .collection("DiciplineDetails")
            .findOne({ DISCIPLINE: disciplineMinor?.DISCIPLINE });

          //-------------
          //Major and Minor Papers of Major Minor Discipline
          //-----------

          const paperMajorDiscipline1 = await paper
            .collection("PaperDetails")
            .find({
              CBCS_CATEGORY: "MAJOR",
              DISCIPLINE: disciplineMajor1Details?.DISCIPLINE,
              Semester: "I",
            })
            .toArray();

          // const paperMinorDiscipline1 = await paper.collection("PaperDetails").findOne({CBCS_CATEGORY:"MINOR", String_Code: disciplineMajor1?.String_Code})

          const paperMajorDiscipline2 = await paper
            .collection("PaperDetails")
            .find({
              CBCS_CATEGORY: "MAJOR",
              DISCIPLINE: disciplineMajor2Details?.DISCIPLINE,
              Semester: "I",
            })
            .toArray();

          // const paperMinorDiscipline2 = await paper.collection("PaperDetails").findOne({CBCS_CATEGORY:"MINOR", String_Code: disciplineMajor2?.String_Code})

          const paperMajorDiscipline3 = await paper
            .collection("PaperDetails")
            .find({
              CBCS_CATEGORY: "MAJOR",
              DISCIPLINE: disciplineMajor3Details?.DISCIPLINE,
              Semester: "I",
            })
            .toArray();

          const paperMinorDiscipline = await paper
            .collection("PaperDetails")
            .findOne({
              CBCS_CATEGORY: "MINOR",
              DISCIPLINE: disciplineMinorDetails?.DISCIPLINE,
              Semester: "I",
            });

          program = await CoursesDB.collection("COURSES").findOne({
            PRG_CODE: row.PRG_CODE,
            CourseNameCode: parseInt(row.cc),
            TYPE: "NEP",
          });

          // WRONG PROGRAM
          if (!program || program.PRG_CODE !== PRG_CODE) {
            row.Reason = "Check Programm Code";
            wrongRows.push(row);
            continue;
          }

          const unit = await CodeDB.collection("UNITCODE").findOne({
            Unit_Code: row.uc,
          });

          if (!unit) {
            row.Reason = "Check Unit";
            wrongRows.push(row);
            continue;
          }

          //Regular or Ex
          const YearCat = row.cat === 1 ? "Regular Candidate" : "Ex-Student";

          // console.log("Year Category", YearCat)

          // INSERT CLEAN DATA
          recordsToInsert.push({
            Profile: {
              Program: row?.course || "Bachelor of Commerce",
              PRG_CODE: PRG_CODE,
              Session: myobj.session,
              FormNumber: row.fn,
              CuetRollNumber: row.trn,
              ProgrameName: program.Full_Form,
              Unit: unit ? unit.Unit_Name : null,
              EnrolmentNumber: row.en.toString(),
              Name: row.nm,
              FatherName: row.gn,
              MotherName: row.mn,
              ABCIdNumber: row.abc,
              Gender: row.gen,
              SocialCategory: row.scat,
              AdharNumber: row.adhar,
              DateofBirth: row.dob,
              YearOfAdmission: year,
              DateOfModification: "",
              DateofCreation: formattedDate,
              PDF: "PDF",
              Candidature: "Active",
            },

            Result: {
              PRG_CODE: PRG_CODE,
              Session: myobj.session,
              EnrolmentNumber: row.en.toString(),
              RollNumber: row.rn,
              YearCategory: YearCat,
              //Discipline 1
              ...(disciplineMajor1?.DISCIPLINE && {
                MajorDiscipline1: disciplineMajor1.DISCIPLINE,
              }),

              ...(disciplineMajor1Details?.DISCIPLINE && {
                ...(disciplineMajor1Details?.MajorCiaMax != null && {
                  MajorDiscipline1CiaMax: disciplineMajor1Details.MajorCiaMax,
                  MajorDiscipline1CiaObtained: "",
                }),
                // ...(disciplineMajor1Details?.MajorPracticleMax != null && {
                //   MajorDiscipline1PracticalMax:
                //     disciplineMajor1Details.MajorPracticleMax,
                //   MajorDiscipline1PracticalObtained: "",
                // }),

                // ...(disciplineMajor1Details?.MajorPracticleCreditMax !=
                //   null && {
                //   MajorDiscipline1PracticalCreditMax:
                //     disciplineMajor1Details.MajorPracticleCreditMax,
                //   MajorDiscipline1PracticalObtained: "",
                // }),
                ...(disciplineMajor1Details?.MajorTotalMax != null && {
                  MajorDiscipline1TotalMax:
                    disciplineMajor1Details.MajorTotalMax,
                  MajorDiscipline1TotalObtained: "",
                }),

                ...(disciplineMajor1Details?.MajorTotalCreditMax != null && {
                  MajorDiscipline1TotalCreditMax:
                    disciplineMajor1Details.MajorTotalCreditMax,
                  MajorDiscipline1TotalCreditObtained: "",
                }),
              }),

              //Discipline 1 Major Paper 1

              ...(paperMajorDiscipline1[0]?.COURSE_NAME != null && {
                MajorDiscipline1Paper1: paperMajorDiscipline1[0]?.COURSE_NAME,
                ...(disciplineMajor1Details?.Major1Max != null && {
                  MajorDiscipline1Paper1Max: disciplineMajor1Details?.Major1Max,
                  MajorDiscipline1Paper1Obtained: "",
                }),
                ...(disciplineMajor1Details?.Major1CreditMax != null && {
                  MajorDiscipline1Paper1CreditMax:
                    disciplineMajor1Details?.Major1CreditMax,
                  MajorDiscipline1Paper1CreditObtained: "",
                }),
              }),

              //Discipline 2
              ...(disciplineMajor2?.DISCIPLINE && {
                MajorDiscipline2: disciplineMajor2?.DISCIPLINE,
                ...(disciplineMajor2Details?.MajorCiaMax != null && {
                  MajorDiscipline2CiaMax: disciplineMajor2Details?.MajorCiaMax,
                  MajorDiscipline2CiaObtained: "",
                }),
                // ...(disciplineMajor2Details?.MajorPracticleMax != null && {
                //   MajorDiscipline2PracticalMax:
                //     disciplineMajor2Details?.MajorPracticleMax,
                //   MajorDiscipline2PracticalObtained: "",
                // }),
                // ...(disciplineMajor2Details?.MajorPracticleCreditMax !=
                //   null && {
                //   MajorDiscipline2PracticalCreditMax:
                //     disciplineMajor2Details?.MajorPracticleCreditMax,
                //   MajorDiscipline2PracticalCreditObtained: "",
                // }),
                ...(disciplineMajor2Details?.MajorTotalMax != null && {
                  MajorDiscipline2TotalMax:
                    disciplineMajor2Details?.MajorTotalMax,
                  MajorDiscipline2TotalObtained: "",
                }),
                ...(disciplineMajor2Details?.MajorTotalCreditMax != null && {
                  MajorDiscipline2TotalCreditMax:
                    disciplineMajor2Details?.MajorTotalCreditMax,
                  MajorDiscipline2TotalCreditObtained: "",
                }),
              }),

              //Discipline 2 Major Paper 1

              ...(paperMajorDiscipline2[0]?.COURSE_NAME && {
                MajorDiscipline2Paper1: paperMajorDiscipline2[0]?.COURSE_NAME,
                ...(disciplineMajor2Details?.Major1Max != null && {
                  MajorDiscipline2Paper1Max: disciplineMajor2Details?.Major1Max,
                  MajorDiscipline2Paper1Obtained: "",
                }),
                ...(disciplineMajor2Details?.Major1CreditMax != null && {
                  MajorDiscipline2Paper1CreditMax:
                    disciplineMajor2Details?.Major1CreditMax,
                  MajorDiscipline2Paper1CreditObtained: "",
                }),
              }),

              //Discipline 3
              ...(disciplineMajor3?.DISCIPLINE && {
                MajorDiscipline3: disciplineMajor3?.DISCIPLINE,
                ...(disciplineMajor3Details?.MajorCiaMax != null && {
                  MajorDiscipline3CiaMax: disciplineMajor3Details?.MajorCiaMax,
                  MajorDiscipline3CiaObtained: "",
                }),
                // ...(disciplineMajor3Details?.MajorPracticleMax != null && {
                //   MajorDiscipline3PracticleMax:
                //     disciplineMajor3Details?.MajorPracticleMax,
                //   MajorDiscipline3PracticleObtained: "",
                // }),
                // ...(disciplineMajor3Details?.MajorPracticleCreditMax !=
                //   null && {
                //   MajorDiscipline3PracticleCreditMax:
                //     disciplineMajor3Details?.MajorPracticleCreditMax,
                //   MajorDiscipline3PracticleCreditObtained: "",
                // }),
                ...(disciplineMajor3Details?.MajorTotalMax != null && {
                  MajorDiscipline3TotalMax:
                    disciplineMajor3Details?.MajorTotalMax,
                  MajorDiscipline3TotalObtained: "",
                }),
                ...(disciplineMajor3Details?.MajorTotalCreditMax != null && {
                  MajorDiscipline3TotalCreditMax:
                    disciplineMajor3Details?.MajorTotalCreditMax,
                  MajorDiscipline3TotalCreditObtained: "",
                }),
              }),

              //Discipline 3 Major Paper 1

              ...(paperMajorDiscipline3[0]?.COURSE_NAME && {
                MajorDiscipline3Paper1: paperMajorDiscipline3[0]?.COURSE_NAME,
                ...(disciplineMajor3Details?.Major1Max != null && {
                  MajorDiscipline3Paper1Max: disciplineMajor3Details?.Major1Max,
                  MajorDiscipline3Paper1Obtained: "",
                }),
                ...(disciplineMajor3Details?.Major1CreditMax != null && {
                  MajorDiscipline3Paper1CreditMax:
                    disciplineMajor3Details?.Major1CreditMax,
                  MajorDiscipline3Paper1CreditObtained: "",
                }),
              }),

              //Minor Discipline
              ...(disciplineMinorDetails?.DISCIPLINE && {
                MinorDiscipline: disciplineMinorDetails?.DISCIPLINE,
              }),

              //Minor  Discipline Papers
              ...(paperMinorDiscipline?.COURSE_NAME && {
                MinorDisciplinePaper: paperMinorDiscipline?.COURSE_NAME,
                ...(disciplineMinorDetails?.Minor1Max != null && {
                  MinorDisciplinePaperMax: disciplineMinorDetails?.Minor1Max,
                  MinorDisciplinePaperObtained: "",
                }),
                ...(disciplineMinorDetails?.Minor1CreditMax != null && {
                  MinorDisciplinePaperCreditMax:
                    disciplineMinorDetails?.Minor1CreditMax,
                  MinorDisciplinePaperCreditObtained: "",
                }),
                ...(disciplineMinorDetails?.Minor1CiaMax != null && {
                  MinorDisciplineCiaMax: disciplineMinorDetails?.Minor1CiaMax,
                  MinorDisciplineCiaObtained: "",
                }),
                // ...(disciplineMinorDetails?.Minor1PracticleMax != null && {
                //   MinorDisciplinePracticalMax:
                //     disciplineMinorDetails?.Minor1PracticleMax,
                //   MinorDisciplineCiaObtained: "",
                // }),
                // ...(disciplineMinorDetails?.Minor1PracticleCreditMax !=
                //   null && {
                //   MinorDisciplinePracticalCreditMax:
                //     disciplineMinorDetails?.Minor1PracticleCreditMax,
                //   MinorDisciplinePracticalCreditObtained: "",
                // }),
                ...(disciplineMinorDetails?.MinorTotalMax != null && {
                  MinorDisciplineTotalMax:
                    disciplineMinorDetails?.MinorTotalMax,
                  MinorDisciplineTotalObtained: "",
                }),
                ...(disciplineMinorDetails?.MinorCreditMax != null && {
                  MinorDisciplineCreditMax:
                    disciplineMinorDetails?.MinorCreditMax,
                  MinorDisciplineCreditObtained: "",
                }),
              }),
              ...(row?.skil != null && {
                Skill: row?.skil,
              }),
              PDF: "PDF",
            },

            //Transcript
            // TS: {
            //   PRG_CODE: PRG_CODE,
            //   DB_CL: program.DB_CL + "1",
            //   Session: myobj.session,
            //   EnrolmentNumber: row.en,
            //   RollNumber: row.rn,
            //   ...(disciplineMajor1?.DISCIPLINE != null && {
            //     MajorDiscipline1: disciplineMajor1?.DISCIPLINE,
            //   }),
            //   ...(paperMajorDiscipline1[0]?.COURSE_NAME != null && {
            //     MajorDiscipline1Paper1: paperMajorDiscipline1[0]?.COURSE_NAME,
            //   }),

            //   ...(disciplineMajor2?.DISCIPLINE != null && {
            //     MajorDiscipline2: disciplineMajor2?.DISCIPLINE,
            //   }),
            //   ...(paperMajorDiscipline2[0]?.COURSE_NAME != null && {
            //     MajorDiscipline2Paper1: paperMajorDiscipline2[0]?.COURSE_NAME,
            //   }),

            //   ...(disciplineMajor3?.DISCIPLINE != null && {
            //     MajorDiscipline3: disciplineMajor3?.DISCIPLINE,
            //   }),
            //   ...(paperMajorDiscipline3[0]?.COURSE_NAME != null && {
            //     MajorDiscipline3Paper1: paperMajorDiscipline3[0]?.COURSE_NAME,
            //   }),

            //   ...(disciplineMinor?.DISCIPLINE != null && {
            //     MinorDiscipline: disciplineMinor?.DISCIPLINE,
            //   }),
            //   ...(paperMinorDiscipline?.COURSE_NAME != null && {
            //     MinorDisciplinePaper: paperMinorDiscipline?.COURSE_NAME,
            //   }),
            //   ...(row?.skil != null && {
            //     Skill: row?.skil,
            //   }),
            // },
          });
        }
      } else {
        // -----------------------------
        // BA/BSC
        // -----------------------------

        for (const row of data) {
          //--------------
          //Discipline
          //-----------
          const disciplineMajor1 = await discipline
            .collection("Discipline")
            .findOne({ Number_Code: row.sb11 });
          const disciplineMajor2 = await discipline
            .collection("Discipline")
            .findOne({ Number_Code: row.sb12 });
          const disciplineMinor = await discipline
            .collection("Discipline")
            .findOne({ Number_Code: row.sb13 });

          //-------------------
          //Discipline Paper marks details
          //--------------------
          const disciplineMajor1Details = await discipline
            .collection("DiciplineDetails")
            .findOne({ DISCIPLINE: disciplineMajor1?.DISCIPLINE });
          const disciplineMajor2Details = await discipline
            .collection("DiciplineDetails")
            .findOne({ DISCIPLINE: disciplineMajor2?.DISCIPLINE });
          const disciplineMinorDetails = await discipline
            .collection("DiciplineDetails")
            .findOne({ DISCIPLINE: disciplineMinor?.DISCIPLINE });

          // console.log("Details", disciplineMinorDetails)

          //-------------
          //Major and Minor Papers of Major Minor Discipline
          //-----------

          const MajorDiscipline1 = await paper
            .collection("PaperDetails")
            .find({
              CBCS_CATEGORY: "MAJOR",
              String_Code: disciplineMajor1?.String_Code,
              Semester: "I",
            })
            .toArray();

          const paperMajorDiscipline1 =
            MajorDiscipline1?.filter((p) => {
              return p?.TYPE === "THEORY" && p?.COURSE_NAME !== "CIA";
            }) ?? [];

          const PracticalMajorDiscipline1 =
            MajorDiscipline1.filter((p) => p?.TYPE === "PRACTICAL") ?? [];

          const MajorDiscipline2 = await paper
            .collection("PaperDetails")
            .find({
              CBCS_CATEGORY: "MAJOR",
              String_Code: disciplineMajor2?.String_Code,
              Semester: "I",
            })
            .toArray();

          const paperMajorDiscipline2 =
            MajorDiscipline2?.filter((p) => {
              return p?.TYPE === "THEORY" && p?.COURSE_NAME !== "CIA";
            }) ?? [];

          const PracticalMajorDiscipline2 =
            MajorDiscipline2.filter((p) => p?.TYPE === "PRACTICAL") ?? [];

          const MinorDiscipline = await paper
            .collection("PaperDetails")
            .find({
              CBCS_CATEGORY: "MINOR",
              String_Code: disciplineMinor?.String_Code,
              Semester: "I",
            })
            .toArray();

          const paperMinorDiscipline =
            MinorDiscipline?.filter((p) => {
              return p?.TYPE === "THEORY" && p?.COURSE_NAME !== "CIA";
            }) ?? [];

          const PracticalMinorDiscipline =
            MinorDiscipline.filter((p) => p?.TYPE === "PRACTICAL") ?? [];

          // console.log("Paper", paperMajorDiscipline1)

          program = await CoursesDB.collection("COURSES").findOne({
            PRG_CODE: row.PRG_CODE,
            CourseNameCode: parseInt(row.cc),
            TYPE: "NEP",
          });

          // WRONG PROGRAM
          if (!program || program.PRG_CODE !== PRG_CODE) {
            row.Reason = "Check Program Code";
            wrongRows.push(row);
            continue;
          }

          const unit = await CodeDB.collection("UNITCODE").findOne({
            Unit_Code: row.uc,
          });

          if (!unit) {
            row.Resaon = "Check Unit";
            wrongRows.push(row);
            continue;
          }

          if (!row.course) {
            row.Reason =
              "Program Name i.e. Bahcelor of Science (Math/Bio) or Bachelor of Arts should be present with heading 'course'";
            wrongRows.push(row);
            continue;
          }

          //Regular or Ex
          const YearCat = row.cat === 1 ? "Regular Candidate" : "Ex-Student";

          // INSERT CLEAN DATA
          recordsToInsert.push({
            Profile: {
              Program: row.course,
              PRG_CODE: PRG_CODE,
              Session: myobj.session,
              FormNumber: row.fn,
              CuetRollNumber: row.trn,
              ProgrameName: program.Full_Form,
              Unit: unit ? unit.Unit_Name : null,
              EnrolmentNumber: row.en.toString(),
              Name: row.nm,
              FatherName: row.gn,
              MotherName: row.mn,
              ABCIdNumber: row.abc,
              Gender: row.gen,
              SocialCategory: row.scat,
              AdharNumber: row.adhar,
              DateofBirth: row.dob,
              YearOfAdmission: year,
              DateOfModification: "",
              DateofCreation: formattedDate,
              PDF: "PDF",
              Candidature: "Active",
            },

            Result: {
              PRG_CODE: PRG_CODE,
              Session: myobj.session,
              EnrolmentNumber: row.en.toString(),
              RollNumber: row.rn,
              YearCategory: YearCat,

              //Discipline 1
              ...(disciplineMajor1?.DISCIPLINE && {
                MajorDiscipline1: disciplineMajor1.DISCIPLINE,
              }),
              ...(disciplineMajor1Details?.DISCIPLINE && {
                ...(disciplineMajor1Details?.MajorCiaMax != null && {
                  MajorDiscipline1CiaMax: disciplineMajor1Details.MajorCiaMax,
                }),
                // ...(disciplineMajor1Details?.MajorPracticleMax != null && {
                //   MajorDiscipline1PracticalMax:
                //     disciplineMajor1Details.MajorPracticleMax,
                // }),

                // ...(disciplineMajor1Details?.MajorPracticleCreditMax !=
                //   null && {
                //   MajorDiscipline1PracticalCreditMax:
                //     disciplineMajor1Details.MajorPracticleCreditMax,
                // }),
                ...(disciplineMajor1Details?.MajorTotalMax != null && {
                  MajorDiscipline1TotalMax:
                    disciplineMajor1Details.MajorTotalMax,
                }),

                ...(disciplineMajor1Details?.MajorTotalCreditMax != null && {
                  MajorDiscipline1TotalCreditMax:
                    disciplineMajor1Details.MajorTotalCreditMax,
                }),
              }),

              //Discipline 1 Major Paper 1

              ...(paperMajorDiscipline1[0]?.COURSE_NAME != null && {
                MajorDiscipline1Paper1: paperMajorDiscipline1[0]?.COURSE_NAME,
                ...(disciplineMajor1Details?.Major1Max != null && {
                  MajorDiscipline1Paper1Max: disciplineMajor1Details?.Major1Max,
                }),

                ...(disciplineMajor1Details?.Major1CreditMax != null && {
                  MajorDiscipline1Paper1CreditMax:
                    disciplineMajor1Details?.Major1CreditMax,
                }),
              }),

              //Discipline 1 Major Paper 2
              ...(paperMajorDiscipline1[1]?.COURSE_NAME != null && {
                MajorDiscipline1Paper2: paperMajorDiscipline1[1]?.COURSE_NAME,

                ...(disciplineMajor1Details?.Major2Max != null && {
                  MajorDiscipline1Paper2Max: disciplineMajor1Details?.Major2Max,
                }),
                ...(disciplineMajor1Details?.Major2CreditMax != null && {
                  MajorDiscipline1Paper2CreditMax:
                    disciplineMajor1Details?.Major2CreditMax,
                }),
              }),

              //Discipline 1 Major Paper 3

              ...(paperMajorDiscipline1[2]?.COURSE_NAME != null && {
                MajorDiscipline1Paper3: paperMajorDiscipline1[2]?.COURSE_NAME,
                ...(disciplineMajor1Details?.Major3Max != null && {
                  MajorDiscipline1Paper3Max: disciplineMajor1Details?.Major3Max,
                }),
                ...(disciplineMajor1Details?.Major3CreditMax != null && {
                  MajorDiscipline1Paper3CreditMax:
                    disciplineMajor1Details?.Major3CreditMax,
                }),
              }),

              //Discipline 1 Practical

              ...(PracticalMajorDiscipline1[0]?.COURSE_NAME != null && {
                MajorDiscipline1Practical:
                  PracticalMajorDiscipline1[0]?.COURSE_NAME,
                ...(disciplineMajor1Details?.MajorPracticleMax != null && {
                  MajorDiscipline1PracticalMax:
                    disciplineMajor1Details?.MajorPracticleMax,
                }),
                ...(disciplineMajor1Details?.MajorPracticleCreditMax !=
                  null && {
                  MajorDiscipline1PracticalCreditMax:
                    disciplineMajor1Details?.MajorPracticleCreditMax,
                }),
              }),

              //Discipline 2
              ...(disciplineMajor2?.DISCIPLINE && {
                MajorDiscipline2: disciplineMajor2?.DISCIPLINE,
                ...(disciplineMajor2Details?.MajorCiaMax != null && {
                  MajorDiscipline2CiaMax: disciplineMajor2Details?.MajorCiaMax,
                }),
                // ...(disciplineMajor2Details?.MajorPracticalMax != null && {
                //   MajorDiscipline2PracticalMax:
                //     disciplineMajor2Details?.MajorPracticalMax,
                // }),
                // ...(disciplineMajor2Details?.MajorPracticalCreditMax !=
                //   null && {
                //   MajorDiscipline2PracticalCreditMax:
                //     disciplineMajor2Details?.MajorPracticalCreditMax,
                // }),
                ...(disciplineMajor2Details?.MajorTotalMax != null && {
                  MajorDiscipline2TotalMax:
                    disciplineMajor2Details?.MajorTotalMax,
                }),
                ...(disciplineMajor2Details?.MajorTotalCreditMax != null && {
                  MajorDiscipline2TotalCreditMax:
                    disciplineMajor2Details?.MajorTotalCreditMax,
                }),
              }),

              //Discipline 2 Major Paper 1

              ...(paperMajorDiscipline2[0]?.COURSE_NAME && {
                MajorDiscipline2Paper1: paperMajorDiscipline2[0]?.COURSE_NAME,
                ...(disciplineMajor2Details?.Major1Max != null && {
                  MajorDiscipline2Paper1Max: disciplineMajor2Details?.Major1Max,
                }),
                ...(disciplineMajor2Details?.Major1CreditMax != null && {
                  MajorDiscipline2Paper1CreditMax:
                    disciplineMajor2Details?.Major1CreditMax,
                }),
              }),

              //Discipline 2 Major Paper 2

              ...(paperMajorDiscipline2[1]?.COURSE_NAME && {
                MajorDiscipline2Paper2: paperMajorDiscipline2[1]?.COURSE_NAME,
                ...(disciplineMajor2Details?.Major2Max != null && {
                  MajorDiscipline2Paper2Max: disciplineMajor2Details?.Major2Max,
                }),
                ...(disciplineMajor2Details?.Major2CreditMax != null && {
                  MajorDiscipline2Paper2CreditMax:
                    disciplineMajor2Details?.Major2CreditMax,
                }),
              }),

              //Discipline 2 Major Paper 3

              ...(paperMajorDiscipline2[2]?.COURSE_NAME && {
                MajorDiscipline2Paper3: paperMajorDiscipline2[2]?.COURSE_NAME,
                ...(disciplineMajor2Details?.Major3Max != null && {
                  MajorDiscipline2Paper3Max: disciplineMajor2Details?.Major3Max,
                }),
                ...(disciplineMajor2Details?.Major3CreditMax != null && {
                  MajorDiscipline2Paper3CreditMax:
                    disciplineMajor2Details?.Major3CreditMax,
                }),
              }),

              //Discipline 2 Practical

              ...(PracticalMajorDiscipline2[0]?.COURSE_NAME != null && {
                MajorDiscipline2Practical:
                  PracticalMajorDiscipline2[0]?.COURSE_NAME,
                ...(disciplineMajor2Details?.MajorPracticleMax != null && {
                  MajorDiscipline2PracticalMax:
                    disciplineMajor2Details?.MajorPracticleMax,
                }),
                ...(disciplineMajor2Details?.MajorPracticleCreditMax !=
                  null && {
                  MajorDiscipline2PracticalCreditMax:
                    disciplineMajor2Details?.MajorPracticleCreditMax,
                }),
              }),

              //Minor Discipline

              ...(disciplineMinorDetails?.DISCIPLINE && {
                MinorDiscipline: disciplineMinorDetails?.DISCIPLINE,
                ...(disciplineMinorDetails?.Minor1CiaMax != null && {
                  MinorDisciplineCiaMax: disciplineMinorDetails?.Minor1CiaMax,
                }),
                // ...(disciplineMinorDetails?.Minor1PracticalMax != null && {
                //   MinorDisciplinePracticalMax:
                //     disciplineMinorDetails?.Minor1PracticleMax,
                // }),
                // ...(disciplineMinorDetails?.Minor1PracticalCreditMax !=
                //   null && {
                //   MinorDisciplinePracticalCreditMax:
                //     disciplineMinorDetails?.Minor1PracticleCreditMax,
                // }),
                ...(disciplineMinorDetails?.MinorTotalMax != null && {
                  MinorDisciplineTotalMax:
                    disciplineMinorDetails?.MinorTotalMax,
                }),

                ...(disciplineMinorDetails?.MinorCreditMax != null && {
                  MinorDisciplineTotalCreditMax:
                    disciplineMinorDetails?.MinorCreditMax,
                }),
              }),

              //Minor  Discipline Papers
              ...(paperMinorDiscipline[0]?.COURSE_NAME != null && {
                MinorDisciplinePaper: paperMinorDiscipline[0]?.COURSE_NAME,
                ...(disciplineMinorDetails?.Minor1Max != null && {
                  MinorDisciplinePaperMax: disciplineMinorDetails?.Minor1Max,
                }),
                ...(disciplineMinorDetails?.Minor1CreditMax != null && {
                  MinorDisciplinePaperCreditMax:
                    disciplineMinorDetails?.Minor1CreditMax,
                }),
              }),

              //Minor  Discipline Practical

              ...(PracticalMinorDiscipline[0]?.COURSE_NAME != null && {
                MinorDisciplinePractical:
                  PracticalMinorDiscipline[0]?.COURSE_NAME,
                ...(disciplineMinorDetails?.Minor1PracticleMax != null && {
                  MinorDisciplinePracticalMax:
                    disciplineMinorDetails?.Minor1PracticleMax,
                }),
                ...(disciplineMinorDetails?.Minor1PracticleCreditMax !=
                  null && {
                  MinorDisciplinePracticalCreditMax:
                    disciplineMinorDetails?.Minor1PracticleCreditMax,
                }),
              }),
              ...(row?.skil != null && {
                Skill: row?.skil,
              }),
              PDF: "PDF",
            },

            //Transcript
            // TS: {
            //   PRG_CODE: PRG_CODE,
            //   DB_CL: program.DB_CL + "1",
            //   Session: myobj.session,
            //   EnrolmentNumber: row.en,
            //   RollNumber: row.rn,
            //   ...(disciplineMajor1?.DISCIPLINE != null && {
            //     MajorDiscipline1: disciplineMajor1?.DISCIPLINE,
            //   }),
            //   ...(paperMajorDiscipline1[0]?.COURSE_NAME != null && {
            //     MajorDiscipline1Paper1: paperMajorDiscipline1[0]?.COURSE_NAME,
            //   }),
            //   ...(paperMajorDiscipline1[1]?.COURSE_NAME != null && {
            //     MajorDiscipline1Paper2: paperMajorDiscipline1[1]?.COURSE_NAME,
            //   }),
            //   ...(paperMajorDiscipline1[2]?.COURSE_NAME != null && {
            //     MajorDiscipline1Paper3: paperMajorDiscipline1[2]?.COURSE_NAME,
            //   }),
            //   ...(PracticalMajorDiscipline1[0]?.COURSE_NAME != null && {
            //     MajorDiscipline1Practical:
            //       PracticalMajorDiscipline1[0]?.COURSE_NAME,
            //   }),

            //   ...(disciplineMajor2?.DISCIPLINE != null && {
            //     MajorDiscipline2: disciplineMajor2?.DISCIPLINE,
            //   }),
            //   ...(paperMajorDiscipline2[0]?.COURSE_NAME != null && {
            //     MajorDiscipline2Paper1: paperMajorDiscipline2[0]?.COURSE_NAME,
            //   }),
            //   ...(paperMajorDiscipline2[1]?.COURSE_NAME != null && {
            //     MajorDiscipline2Paper2: paperMajorDiscipline2[1]?.COURSE_NAME,
            //   }),
            //   ...(paperMajorDiscipline2[2]?.COURSE_NAME != null && {
            //     MajorDiscipline2Paper3: paperMajorDiscipline2[2]?.COURSE_NAME,
            //   }),
            //   ...(PracticalMajorDiscipline2[0]?.COURSE_NAME != null && {
            //     MajorDiscipline2Practical:
            //       PracticalMajorDiscipline2[0]?.COURSE_NAME,
            //   }),
            //   ...(disciplineMinor?.DISCIPLINE != null && {
            //     MinorDiscipline: disciplineMinor?.DISCIPLINE,
            //   }),
            //   ...(paperMinorDiscipline?.COURSE_NAME != null && {
            //     MinorDisciplinePaper: paperMinorDiscipline?.COURSE_NAME,
            //   }),
            //   ...(PracticalMinorDiscipline[0]?.COURSE_NAME != null && {
            //     MinorDisciplinePractical:
            //       PracticalMinorDiscipline[0]?.COURSE_NAME,
            //   }),
            //   ...(row?.skil != null && {
            //     Skill: row?.skil,
            //   }),
            // },
          });
        }
      }

      // -----------------------------
      // SEPARATE INTO 3 COLLECTION ARRAYS
      // -----------------------------
      let profileData = [];
      let resultData = [];
      let tsData = [];

      for (const rec of recordsToInsert) {
        profileData.push(rec.Profile);
        resultData.push(rec.Result);
        tsData.push(rec.TS);
      }

      // console.log("Result Data", resultData)

      // -----------------------------
      // INSERT INTO 3 COLLECTIONS
      // -----------------------------
      const AdmissionDB = client.db("NepUG");

      if (profileData.length > 0) {
        await AdmissionDB.collection(`${program.DB_CL}_PROFILE`).insertMany(
          profileData,
        );
      }

      if (resultData.length > 0) {
        await AdmissionDB.collection(`${program.DB_CL}1_RESULT`).insertMany(
          resultData,
        );
      }

      // if (tsData.length > 0) {
      //   await AdmissionDB.collection(`${program.DB_CL}_TS`).insertMany(tsData);
      // }

      // -----------------------------
      // HANDLE WRONG PROGRAM ROWS
      // -----------------------------
      if (wrongRows.length > 0) {
        const ws = XLSX.utils.json_to_sheet(wrongRows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Wrong_Data");

        const exportBuffer = XLSX.write(wb, {
          type: "buffer",
          bookType: "xlsx",
        });

        res.setHeader(
          "Content-Disposition",
          "attachment; filename=Report.xlsx",
        );
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
        res.setHeader(
          "X-Message",
          `Total ${recordsToInsert.length} valid candidates`,
        );

        return res.send(exportBuffer);
      }

      // -----------------------------
      // FINAL SUCCESS RESPONSE
      // -----------------------------
      res.status(200).send({
        status: "Success",
        message: `Total ${recordsToInsert.length} candidates of ${program.Full_Form}`,
      });
    } catch (error) {
      console.log(error);
      res.status(200).send({
        status: "Failed",
        message: "There is some problem",
      });
    } finally {
      await client.close();
    }
  };

  //=========================================
  //========UNIT CODES======================
  //=========================================

  static getUnit = async (req, res) => {
    const client = new MongoClient(URL);

    try {
      await client.connect();
      const database = client.db("CODE");
      const data = await database.collection("UNITCODE").find().toArray();

      res.send({
        status: "success",
        message: "UG Courses",
        data: data,
      });
    } catch (error) {
      console.error("Error fetching UNITCODE:", error);
      res.status(500).send({
        status: "error",
        message: "Failed to fetch data",
      });
    } finally {
      await client.close();
    }
  };

  //=========================================
  //========NEP UNITS======================
  //=========================================

  static getNEPUnits = async (req, res) => {
    const myobj = req.body;
    // console.log("Data from front", myobj)

    const client = new MongoClient(URL);

    try {
      await client.connect();
      const data = await client
        .db("NepUG")
        .collection(myobj.sem.toString().slice(0, 3) + "_PROFILE")
        .distinct(
          "Unit",
          // { Session: myobj.session }
        );
      // console.log("Data", data)
      res.send({
        status: "success",
        message: "NEP Units",
        data: data,
      });
    } catch (error) {
      console.error("Error fetching NEPUNIT:", error);
      res.status(500).send({
        status: "error",
        message: "Failed to fetch data",
      });
    } finally {
      // await client.close();
    }
  };

  //============
  // Upload of Marks / Skill
  //============

  static UploadMarks = async (req, res) => {
    const myobj = req.body;

    if (!req.file) {
      return res.status(200).send({
        status: "Fail",
        message: "Excel file is required",
      });
    }

    const client = new MongoClient(URL);

    try {
      // =========================
      // READ EXCEL
      // =========================
      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet);

      if (!data.length) {
        return res.send({ status: "Fail", message: "Excel file is empty" });
      }

      const excelColumns = Object.keys(data[0]);

      // =========================
      // DETECT TYPE
      // =========================
      const isSkillUpload = ["RN", "EN", "GRADE", "sk"].every((c) =>
        excelColumns.includes(c),
      );

      const isMarksUpload = ["rn", "sb", "pa", "en", "cat", "mrk11"].every(
        (c) => excelColumns.includes(c),
      );

      if (!isSkillUpload && !isMarksUpload) {
        return res.send({
          status: "Fail",
          message: "Invalid Excel format",
        });
      }

      await client.connect();

      const myobj = req.body;
      const resultCol = client.db("NepUG").collection(myobj.DB_CL + "_RESULT");
      const nepDB = client.db("NEP");

      const sessionCandidates = await resultCol
        .find({ Session: myobj.session })
        .toArray();

      // ⚡ FAST LOOKUP MAP
      const candidateMap = new Map();
      sessionCandidates.forEach((c) => {
        const key = `${String(c.EnrolmentNumber).trim()}_${String(c.RollNumber).trim()}`;
        candidateMap.set(key, c);
      });

      // =========================================================
      // ==================== SKILL UPLOAD ========================
      // =========================================================
      if (isSkillUpload) {
        const reportRows = [];
        const bulkOps = [];

        for (const [index, dt] of data.entries()) {
          const report = {
            row: index + 2,
            RollNumber: dt.RN,
            EnrolmentNumber: dt.EN,
            Skill: dt.sk,
            Grade: dt.GRADE,
            Status: "FAILED",
            Reason: "",
          };

          const key = `${String(dt.EN).trim()}_${String(dt.RN).trim()}`;
          const candidate = candidateMap.get(key);

          if (!candidate) {
            report.Reason = "Candidate not found";
            reportRows.push(report);
            continue;
          }

          let grade = dt.GRADE;

          if (!grade) {
            report.Reason = "Grade missing";
            reportRows.push(report);
            continue;
          }

          grade = grade.toString().trim().toUpperCase();

          // Already filled check
          if (candidate.SkillGrade) {
            report.Reason = "Skill already uploaded";
            reportRows.push(report);
            continue;
          }

          bulkOps.push({
            updateOne: {
              filter: { _id: candidate._id },
              update: {
                $set: {
                  Skill: dt.sk,
                  SkillGrade: grade,
                },
              },
            },
          });

          report.Status = "UPDATED";
          report.Reason = "Skill uploaded successfully";
          reportRows.push(report);
        }

        if (bulkOps.length) {
          await resultCol.bulkWrite(bulkOps);
        }

        const reportSheet = XLSX.utils.json_to_sheet(reportRows);
        const reportBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(reportBook, reportSheet, "Skill Report");

        const buffer = XLSX.write(reportBook, {
          bookType: "xlsx",
          type: "buffer",
        });

        res.setHeader(
          "Content-Disposition",
          "attachment; filename=SkillUploadReport.xlsx",
        );
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );

        return res.send(buffer);
      }

      // =========================================================
      // ==================== MARKS UPLOAD ========================
      // =========================================================

      const reportRows = [];
      const bulkOps = [];

      const updateIfValid = (
        candidate,
        updateFields,
        report,
        obtainedField,
        maxField,
        marks,
      ) => {
        if (
          candidate[obtainedField] !== "" &&
          candidate[obtainedField] != null
        ) {
          return false;
        }

        if (Number(marks) > candidate[maxField]) {
          report.Reason = "Marks greater than maximum";
          return false;
        }

        updateFields[obtainedField] = marks;
        return true;
      };

      for (const [index, dt] of data.entries()) {
        const report = {
          row: index + 2,
          RollNumber: dt.rn,
          EnrolmentNumber: dt.en,
          Marks: dt.mrk11,
          Status: "FAILED",
          Reason: "",
        };

        const discipline = await nepDB
          .collection("DiciplineDetails")
          .findOne({ Number_Code: parseInt(dt.sb), Semester: myobj.sem });

        if (!discipline) {
          report.Reason = "Discipline not found";
          reportRows.push(report);
          continue;
        }

        const disciplineName = discipline.DISCIPLINE.trim();
        report.Discipline = disciplineName;

        const key = `${String(dt.en).trim()}_${String(dt.rn).trim()}`;
        const candidate = candidateMap.get(key);

        if (!candidate) {
          report.Reason = "Candidate not found";
          reportRows.push(report);
          continue;
        }

        const paCode = Number(dt.pa);

        const isMajorTheory = paCode >= 1 && paCode <= 3;
        const isMajorPractical = paCode === 6;
        const isMajorCIA = paCode === 7;

        const isMinorTheory = paCode === 0;
        const isMinorPractical = paCode === 5;
        const isMinorCIA = paCode === 4;

        const disciplineConfig = [
          {
            key: "MajorDiscipline1",
            enabled: true,
            cia: {
              obt: "MajorDiscipline1CiaObtained",
              max: "MajorDiscipline1CiaMax",
            },
            papers: [
              {
                obt: "MajorDiscipline1Paper1Obtained",
                max: "MajorDiscipline1Paper1Max",
              },
              {
                obt: "MajorDiscipline1Paper2Obtained",
                max: "MajorDiscipline1Paper2Max",
              },
              {
                obt: "MajorDiscipline1Paper3Obtained",
                max: "MajorDiscipline1Paper3Max",
              },
            ],
            practical: {
              obt: "MajorDiscipline1PracticalObtained",
              max: "MajorDiscipline1PracticalMax",
            },
          },
          {
            key: "MajorDiscipline2",
            enabled: true,
            cia: {
              obt: "MajorDiscipline2CiaObtained",
              max: "MajorDiscipline2CiaMax",
            },
            papers: [
              {
                obt: "MajorDiscipline2Paper1Obtained",
                max: "MajorDiscipline2Paper1Max",
              },
              {
                obt: "MajorDiscipline2Paper2Obtained",
                max: "MajorDiscipline2Paper2Max",
              },
              {
                obt: "MajorDiscipline2Paper3Obtained",
                max: "MajorDiscipline2Paper3Max",
              },
            ],
            practical: {
              obt: "MajorDiscipline2PracticalObtained",
              max: "MajorDiscipline2PracticalMax",
            },
          },
          {
            key: "MajorDiscipline3",
            enabled: myobj.PRG_Code === "PRE008",
            cia: {
              obt: "MajorDiscipline3CiaObtained",
              max: "MajorDiscipline3CiaMax",
            },
            papers: [
              {
                obt: "MajorDiscipline3Paper1Obtained",
                max: "MajorDiscipline3Paper1Max",
              },
              {
                obt: "MajorDiscipline3Paper2Obtained",
                max: "MajorDiscipline3Paper2Max",
              },
              {
                obt: "MajorDiscipline3Paper3Obtained",
                max: "MajorDiscipline3Paper3Max",
              },
            ],
          },
          {
            key: "MinorDiscipline",
            enabled: true,
            cia: {
              obt: "MinorDisciplineCiaObtained",
              max: "MinorDisciplineCiaMax",
            },
            papers: [
              {
                obt: "MinorDisciplinePaperObtained",
                max: "MinorDisciplinePaperMax",
              },
            ],
            practical: {
              obt: "MinorDisciplinePracticalObtained",
              max: "MinorDisciplinePracticalMax",
            },
          },
        ];

        const updateFields = {};
        let updated = false;

        for (const d of disciplineConfig) {
          if (!d.enabled) continue;
          if (candidate[d.key] !== disciplineName) continue;

          let marks = dt.mrk11;
          if (marks === "" || marks === null || marks === undefined) {
            marks = "AA";
          }

          if (isMajorCIA && d.key.startsWith("Major")) {
            updated ||= updateIfValid(
              candidate,
              updateFields,
              report,
              d.cia.obt,
              d.cia.max,
              marks,
            );
          } else if (isMinorCIA && d.key === "MinorDiscipline") {
            updated ||= updateIfValid(
              candidate,
              updateFields,
              report,
              d.cia.obt,
              d.cia.max,
              marks,
            );
          } else if (
            isMajorPractical &&
            d.key.startsWith("Major") &&
            d.practical
          ) {
            updated ||= updateIfValid(
              candidate,
              updateFields,
              report,
              d.practical.obt,
              d.practical.max,
              marks,
            );
          } else if (
            isMinorPractical &&
            d.key === "MinorDiscipline" &&
            d.practical
          ) {
            updated ||= updateIfValid(
              candidate,
              updateFields,
              report,
              d.practical.obt,
              d.practical.max,
              marks,
            );
          } else if (isMajorTheory && d.key.startsWith("Major")) {
            const paperIndex = Number(paCode) - 1;
            if (paperIndex >= 0 && paperIndex < d.papers.length) {
              const paper = d.papers[paperIndex];
              updated ||= updateIfValid(
                candidate,
                updateFields,
                report,
                paper.obt,
                paper.max,
                marks,
              );
            }
          } else if (isMinorTheory && d.key === "MinorDiscipline") {
            const paper = d.papers[0];
            updated ||= updateIfValid(
              candidate,
              updateFields,
              report,
              paper.obt,
              paper.max,
              marks,
            );
          }
        }

        if (!updated) {
          report.Reason ||= "Paper not linked or marks already uploaded";
          reportRows.push(report);
          continue;
        }

        bulkOps.push({
          updateOne: {
            filter: { _id: candidate._id },
            update: { $set: updateFields },
          },
        });

        report.Status = "UPDATED";
        report.Reason = "Marks uploaded successfully";
        reportRows.push(report);
      }

      if (bulkOps.length) {
        await resultCol.bulkWrite(bulkOps);
      }

      const reportSheet = XLSX.utils.json_to_sheet(reportRows);
      const reportBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(reportBook, reportSheet, "Upload Report");

      const buffer = XLSX.write(reportBook, {
        bookType: "xlsx",
        type: "buffer",
      });

      res.setHeader(
        "Content-Disposition",
        "attachment; filename=MarksUploadReport.xlsx",
      );
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );

      return res.send(buffer);
    } catch (error) {
      console.error(error);
      return res.status(500).send({
        status: "Fail",
        message: "Internal server error",
      });
    } finally {
      await client.close();
    }
  };

  //========================================================================================
  //RESULT CALCULATION
  //========================================================================================

  static MakeResult = async (req, res) => {
    const client = new MongoClient(URL);

    try {
      const myobj = req.body;

      if (!myobj?.sem?.DB_CL || !myobj?.session) {
        return res.status(200).json({
          status: "Fail",
          message: "Invalid request data",
        });
      }

      await client.connect();

      const resultDB = client.db("NepUG");
      const masterDB = client.db("NEP");

      const collection = resultDB.collection(`${myobj.sem.DB_CL}_RESULT`);

      const gradingSystem = await masterDB
        .collection("GradeSystem")
        .find({})
        .toArray();

      const students = await collection
        .find({ Session: myobj.session })
        .toArray();

      if (!students.length) {
        return res.status(404).json({
          status: "Fail",
          message: "No students found for this session",
        });
      }

      if (!(myobj?.sem?.PRG_CODE === "PRE008")) {
        // ======================
        // HELPER FUNCTIONS
        // ======================
        const safeInt = (v) => (v != null && !isNaN(v) ? Number(v) : 0);

        const total = (arr) => arr.map(safeInt).reduce((a, b) => a + b, 0);

        const calc40 = (max) => Math.round(safeInt(max) * 0.4);

        const isPass = (obt, max) => safeInt(obt) >= calc40(max);

        // const invalidNumber = (obt, max) => (obt>=max?"AA":obt)

        const aaj = () => {
          const date = new Date();
          const day = String(date.getDate()).padStart(2, "0");
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const year = date.getFullYear();
          const formattedDate = `${day}/${month}/${year}`;
          return formattedDate;
        };

        const percent = (obt, max) =>
          safeInt(max) === 0
            ? 0
            : Number(((safeInt(obt) / safeInt(max)) * 100).toFixed(2));

        const isAbsent = (arr) =>
          arr.every(
            (v) => v === "AA",
            // || safeInt(v) === 0
          );

        const isAnyAbsent = (arr) => arr.some((v) => v === "AA");

        const getGrade = (p) => {
          if (p === "A") {
            return (
              gradingSystem.find(
                (g) =>
                  g.percentageMarksMin === "A" && g.percentageMarksMax === "A",
              ) || null
            );
          } else {
            return (
              gradingSystem.find(
                (g) =>
                  p >= Number(g.percentageMarksMin) &&
                  p < Number(g.percentageMarksMax),
              ) || null
            );
          }
        };

        const getStatus = (theoryAbsent, practicalAbsent, overallPass) =>
          theoryAbsent || practicalAbsent
            ? "Ab"
            : overallPass
              ? "PASS"
              : "FAIL";

        // ======================
        // BULK + REPORT
        // ======================
        const bulkOps = [];
        const reportRows = [];

        // ======================
        // PROCESS STUDENTS
        // ======================
        for (const s of students) {
          // const updateFields = {};

          // ======================
          // MAJOR 1
          // ======================

          const m1TheoryObt = total([
            s.MajorDiscipline1Paper1Obtained,
            s.MajorDiscipline1Paper2Obtained,
            s.MajorDiscipline1Paper3Obtained,
          ]);

          const m1TheoryMax = total([
            s.MajorDiscipline1Paper1Max,
            s.MajorDiscipline1Paper2Max,
            s.MajorDiscipline1Paper3Max,
          ]);

          const m1Cia = safeInt(s.MajorDiscipline1CiaObtained);

          const m1TotalObt = total([m1TheoryObt, m1Cia]);

          const m1TotalMax = total([m1TheoryMax, s.MajorDiscipline1CiaMax]);

          const m1hasPractical = safeInt(s.MajorDiscipline1PracticalMax) > 0;

          const m1Practical = safeInt(s.MajorDiscipline1PracticalObtained);

          const m1PracticalAbsent =
            m1hasPractical && s.MajorDiscipline1PracticalObtained === "AA";

          const m1GradeObt = total([m1TheoryObt, m1Cia, m1Practical]);

          const m1GradeMax = total([
            m1TheoryMax,
            s.MajorDiscipline1CiaMax,
            s.MajorDiscipline1PracticalMax,
          ]);

          // ---- outputs ----
          let m1OverallPass = false;
          let m1Perc = 0;
          let m1Grade = null;

          // ======================
          // STEP 1: ABSENT
          // ======================
          if (
            isAnyAbsent([
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline1Paper2Obtained,
              s.MajorDiscipline1Paper3Obtained,
            ]) ||
            m1PracticalAbsent
          ) {
            m1OverallPass = false;
            m1Perc = 0;
            m1Grade = getGrade("A"); // Absent grade
          }
          // ======================
          // STEP 2: PRACTICAL FAIL
          // ======================
          else if (
            m1hasPractical &&
            !isPass(
              s.MajorDiscipline1PracticalObtained,
              s.MajorDiscipline1PracticalMax,
            )
          ) {
            m1OverallPass = false;
            m1Perc = 0;
            m1Grade = getGrade(0);
          }
          // ======================
          // STEP 3: THEORY FAIL
          // ======================
          else if (!isPass(m1TotalObt, m1TotalMax)) {
            m1OverallPass = false;
            m1Perc = 0;
            m1Grade = getGrade(0);
          }
          // ======================
          // STEP 4: PASS
          // ======================
          else {
            m1OverallPass = true;
            m1Perc = percent(m1GradeObt, m1GradeMax);
            m1Grade = getGrade(m1Perc);
          }
          // ======================
          // CPS
          // ======================
          const Ci1 = safeInt(s.MajorDiscipline1TotalCreditMax);
          const Gi1 = safeInt(m1Grade?.gradePoint ?? 0);
          const Cps1 = Ci1 * Gi1;

          // ======================
          // MAJOR 2
          // ======================

          const m2TheoryObt = total([
            s.MajorDiscipline2Paper1Obtained,
            s.MajorDiscipline2Paper2Obtained,
            s.MajorDiscipline2Paper3Obtained,
          ]);

          const m2TheoryMax = total([
            s.MajorDiscipline2Paper1Max,
            s.MajorDiscipline2Paper2Max,
            s.MajorDiscipline2Paper3Max,
          ]);

          const m2Cia = safeInt(s.MajorDiscipline2CiaObtained);

          const m2TotalObt = total([m2TheoryObt, m2Cia]);

          const m2TotalMax = total([m2TheoryMax, s.MajorDiscipline2CiaMax]);

          const m2hasPractical = safeInt(s.MajorDiscipline2PracticalMax) > 0;

          const m2Practical = safeInt(s.MajorDiscipline2PracticalObtained);

          const m2PracticalAbsent =
            m2hasPractical && s.MajorDiscipline2PracticalObtained === "AA";

          const m2GradeObt = total([m2TheoryObt, m2Cia, m2Practical]);

          const m2GradeMax = total([
            m2TheoryMax,
            s.MajorDiscipline2CiaMax,
            s.MajorDiscipline2PracticalMax,
          ]);

          // ---- outputs ----
          let m2OverallPass = false;
          let m2Perc = 0;
          let m2Grade = null;

          // ======================
          // STEP 1: ABSENT
          // ======================
          if (
            isAnyAbsent([
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline2Paper2Obtained,
              s.MajorDiscipline2Paper3Obtained,
            ]) ||
            m2PracticalAbsent
          ) {
            m2OverallPass = false;
            m2Perc = 0;
            m2Grade = getGrade("A"); // Absent grade
          }
          // ======================
          // STEP 2: PRACTICAL FAIL
          // ======================
          else if (
            m2hasPractical &&
            !isPass(
              s.MajorDiscipline2PracticalObtained,
              s.MajorDiscipline2PracticalMax,
            )
          ) {
            m2OverallPass = false;
            m2Perc = 0;
            m2Grade = getGrade(0);
          }
          // ======================
          // STEP 3: THEORY FAIL
          // ======================
          else if (!isPass(m2TotalObt, m2TotalMax)) {
            m2OverallPass = false;
            m2Perc = 0;
            m2Grade = getGrade(0);
          }
          // ======================
          // STEP 4: PASS
          // ======================
          else {
            m2OverallPass = true;
            m2Perc = percent(m2GradeObt, m2GradeMax);
            m2Grade = getGrade(m2Perc);
          }
          // ======================
          // CPS
          // ======================
          const Ci2 = safeInt(s.MajorDiscipline2TotalCreditMax);
          const Gi2 = safeInt(m2Grade?.gradePoint ?? 0);
          const Cps2 = Ci2 * Gi2;

          // ======================
          // MINOR
          // ======================

          const minorObt = safeInt(s.MinorDisciplinePaperObtained);

          const minorMax = safeInt(s.MinorDisciplinePaperMax);

          const minorCia = safeInt(s.MinorDisciplineCiaObtained);

          const minorTotalObt = total([minorObt, minorCia]);

          const minorTotalMax = total([minorMax, s.MinorDisciplineCiaMax]);

          const minorHasPractical = safeInt(s.MinorDisciplinePracticalMax) > 0;

          const minorPractical = safeInt(s.MinorDisciplinePracticalObtained);

          const minorPracticalAbsent =
            minorHasPractical && s.MinorDisciplinePracticalObtained === "AA";

          const minorGradeObt = total([
            s.MinorDisciplinePaperObtained,
            s.MinorDisciplineCiaObtained,
            s.MinorDisciplinePracticalObtained,
          ]);

          const minorGradeMax = total([
            s.MinorDisciplinePaperMax,
            s.MinorDisciplineCiaMax,
            s.MinorDisciplinePracticalMax,
          ]);

          // ---- outputs ----
          let minorPass = false;
          let minorPerc = 0;
          let minorGrade = null;

          // ======================
          // STEP 1: ABSENT
          // ======================
          if (
            isAnyAbsent([s.MinorDisciplinePaperObtained]) ||
            minorPracticalAbsent
          ) {
            minorPass = false;
            minorPerc = 0;
            minorGrade = getGrade("A"); // Absent grade
          }
          // ======================
          // STEP 2: PRACTICAL FAIL
          // ======================
          else if (
            minorHasPractical &&
            !isPass(minorPractical, s.MinorDisciplinePracticalMax)
          ) {
            minorPass = false;
            minorPerc = 0;
            minorGrade = getGrade(0);
          }
          // ======================
          // STEP 3: THEORY FAIL
          // ======================
          else if (!isPass(minorTotalObt, minorTotalMax)) {
            minorPass = false;
            minorPerc = 0;
            minorGrade = getGrade(0);
          }
          // ======================
          // STEP 4: PASS
          // ======================
          else {
            minorPass = true;
            minorPerc = percent(minorGradeObt, minorGradeMax);
            minorGrade = getGrade(minorPerc);
          }
          // ======================
          // CPS
          // ======================
          const CiMi = safeInt(s.MinorDisciplineTotalCreditMax);
          const GiMi = safeInt(minorGrade?.gradePoint ?? 0);
          const CpsMi = CiMi * GiMi;

          // ===========================
          // OVER ALL MARKS OBTAINED
          // ===========================
          const OverAllMarksObtained = total([
            m1GradeObt,
            m2GradeObt,
            minorGradeObt,
          ]);

          // ===========================
          // DETENTION RULES FOR RESULT
          // ===========================

          const m1TheoryAbsent = isAnyAbsent([
            s.MajorDiscipline1Paper1Obtained,
            s.MajorDiscipline1Paper2Obtained,
            s.MajorDiscipline1Paper3Obtained,
          ]);

          const m2TheoryAbsent = isAnyAbsent([
            s.MajorDiscipline2Paper1Obtained,
            s.MajorDiscipline2Paper2Obtained,
            s.MajorDiscipline2Paper3Obtained,
          ]);

          const minorTheoryAbsent = isAnyAbsent([
            s.MinorDisciplinePaperObtained,
          ]);

          const m1Status = getStatus(
            m1TheoryAbsent,
            m1PracticalAbsent,
            m1OverallPass,
          );
          const m2Status = getStatus(
            m2TheoryAbsent,
            m2PracticalAbsent,
            m2OverallPass,
          );
          const minorStatus = getStatus(
            minorTheoryAbsent,
            minorPracticalAbsent,
            minorPass,
          );

          // -------------------------
          // NORMALIZE STATUSES
          // -------------------------
          const statuses = [m1Status, m2Status, minorStatus].filter(Boolean); // handles missing Major3 safely

          // -------------------------
          // COUNTS
          // -------------------------
          const failOnlyCount = statuses.filter((s) =>
            ["FAIL", "Ab"].includes(s),
          ).length;

          const hasAbsent = statuses.includes("Ab");

          const allAbsent =
            statuses.length > 0 && statuses.every((s) => s === "Ab");

          const hasUFM =
            statuses.includes("UFM") ||
            [
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline1Paper2Obtained,
              s.MajorDiscipline1Paper3Obtained,
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline2Paper2Obtained,
              s.MajorDiscipline2Paper3Obtained,
              s.MajorDiscipline3Paper1Obtained,
              s.MajorDiscipline3Paper2Obtained,
              s.MajorDiscipline3Paper3Obtained,
              s.MinorDisciplinePaperObtained,
            ].some((v) => v === "UF");

          const hasDET =
            statuses.includes("DET") ||
            [
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline1Paper2Obtained,
              s.MajorDiscipline1Paper3Obtained,
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline2Paper2Obtained,
              s.MajorDiscipline2Paper3Obtained,
              s.MajorDiscipline3Paper1Obtained,
              s.MajorDiscipline3Paper2Obtained,
              s.MajorDiscipline3Paper3Obtained,
              s.MinorDisciplinePaperObtained,
            ].some((v) => v === "DET");

          // -------------------------
          // FINAL RESULT LOGIC
          // -------------------------
          let Result;

          if (hasUFM) {
            Result = "UFM";
          } else if (hasDET) {
            Result = "Detained";
          } else if (allAbsent) {
            Result = "ABSENT";
          } else if (failOnlyCount === 0 && !hasAbsent) {
            Result = "Promoted (P)";
          } else if (failOnlyCount <= 1) {
            Result = "Eligible for Second Examination (Provisionally Promoted)";
          } else {
            Result = "Semester Back (Provisionally Promoted)";
          }

          const Sgpa = Number(
            total([Cps1, Cps2, CpsMi]) / total([Ci1, Ci2, CiMi]),
          ).toFixed(2);

          // ======================
          // FINAL RESULT OBJECT
          // ======================
          const finalResult = {
            // ======================
            // MAJOR 1
            // ======================
            MajorDiscipline1TheoryObtained: m1TheoryObt,
            MajorDiscipline1TotalObtained: m1GradeObt,
            MajorDiscipline1Percentage: m1Perc,
            MajorDiscipline1GradePoint: m1Grade?.gradePoint ?? 0,
            MajorDiscipline1LetterGrade: m1Grade?.letterGrade,
            MajorDiscipline1Classisfication: m1Grade?.classisfication,
            Major1Status: m1Status,
            Major1Cps: Cps1,

            // ======================
            // MAJOR 2
            // ======================
            MajorDiscipline2TheoryObtained: m2TheoryObt,
            MajorDiscipline2TotalObtained: m2GradeObt,
            MajorDiscipline2Percentage: m2Perc,
            MajorDiscipline2GradePoint: m2Grade?.gradePoint ?? 0,
            MajorDiscipline2LetterGrade: m2Grade?.letterGrade,
            MajorDiscipline2Classisfication: m2Grade?.classisfication,
            Major2Status: m2Status,
            Major2Cps: Cps2,

            // ======================
            // MINOR
            // ======================
            MinorDisciplineTotalObtained: minorGradeObt,
            MinorPercentage: minorPerc,
            MinorGradePoint: minorGrade?.gradePoint ?? 0,
            MinorDisciplineLetterGrade: minorGrade?.letterGrade,
            MinorDisciplineClassisfication: minorGrade?.classisfication,
            MinorStatus: minorStatus,
            MinorCps: CpsMi,

            // ======================
            // OVERALL
            // ======================
            Skill: s.Skill,
            OverAllSemMarks: OverAllMarksObtained,
            OverAllResult: Result,
            TotalCpsObtained: total([Cps1, Cps2, CpsMi]),
            TotalCi: total([Ci1, Ci2, CiMi]),
            TotalSgpa: Sgpa,
            TotalGeadeObtained: getGrade(Number(Sgpa * 10))?.letterGrade ?? "",
            TotalGradePoints: getGrade(Number(Sgpa * 10))?.gradePoint ?? "",
            Remarks: "GRADING SYSTEM @40%",
            PDF: "PDF",
            RD: "MF001",
            DOR: aaj(),
          };

          bulkOps.push({
            updateOne: {
              filter: { _id: s._id },
              // update: { $set: { ...updateFields, ...finalResult } },
              update: { $set: { ...finalResult } },
            },
          });

          reportRows.push({
            EnrolmentNumber: s.EnrolmentNumber,
            RollNumber: s.RollNumber,
            ...finalResult,
          });
        }

        if (bulkOps.length) await collection.bulkWrite(bulkOps);

        // ======================
        // EXCEL EXPORT
        // ======================
        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(reportRows);
        XLSX.utils.book_append_sheet(workbook, worksheet, "ResultReport");

        const buffer = XLSX.write(workbook, {
          bookType: "xlsx",
          type: "buffer",
        });

        res.setHeader(
          "Content-Disposition",
          "attachment; filename=ResultReport.xlsx",
        );
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );

        return res.send(buffer);
      }

      // ======================================================================================================
      // BCOM RESULT CALCULATION START FROM HERE
      // =======================================================================================================
      else {
        // ======================
        // HELPER FUNCTIONS
        // ======================
        const safeInt = (v) => (v != null && !isNaN(v) ? Number(v) : 0);

        const total = (arr) => arr.map(safeInt).reduce((a, b) => a + b, 0);

        const calc40 = (max) => Math.round(safeInt(max) * 0.4);

        const isPass = (obt, max) => safeInt(obt) >= calc40(max);

        const aaj = () => {
          const date = new Date();
          const day = String(date.getDate()).padStart(2, "0");
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const year = date.getFullYear();
          const formattedDate = `${day}/${month}/${year}`;
          return formattedDate;
        };

        const percent = (obt, max) =>
          safeInt(max) === 0
            ? 0
            : Math.round((safeInt(obt) / safeInt(max)) * 100);

        // const isAbsent = (arr) => arr.map(safeInt).every((v) => v === 0);

        const isAbsent = (arr) =>
          arr.every((v) => v === "AA" || safeInt(v) === 0);

        const getGrade = (p) => {
          if (p === "A") {
            return (
              gradingSystem.find(
                (g) =>
                  g.percentageMarksMin === "A" && g.percentageMarksMax === "A",
              ) || null
            );
          } else {
            return (
              gradingSystem.find(
                (g) =>
                  p >= Number(g.percentageMarksMin) &&
                  p < Number(g.percentageMarksMax),
              ) || null
            );
          }
        };

        // ======================
        // BULK + REPORT
        // ======================
        const bulkOps = [];
        const reportRows = [];

        // ======================
        // PROCESS STUDENTS
        // ======================
        for (const s of students) {
          // const updateFields = {};

          // ======================
          // MAJOR 1
          // ======================

          const m1TheoryObt = safeInt(s.MajorDiscipline1Paper1Obtained);

          const m1TheoryMax = safeInt(s.MajorDiscipline1Paper1Max);

          // const m1TheoryPass = isPass(m1TheoryObt, m1TheoryMax);

          const m1Cia = safeInt(s.MajorDiscipline1CiaObtained);

          const m1TotalObt = m1TheoryObt + m1Cia;

          const m1GradeObt = m1TheoryObt + m1Cia;
          const m1GradeMax = m1TheoryMax + safeInt(s.MajorDiscipline1CiaMax);

          let m1Grade;
          let m1Perc;

          if (isAbsent([s.MajorDiscipline1Paper1Obtained])) {
            m1Grade = getGrade("A");
            m1Perc = 0;
          } else {
            // m1Perc = m1TheoryPass ? percent(m1GradeObt, m1GradeMax) : 0;
            m1Perc = percent(m1GradeObt, m1GradeMax);
            m1Grade = getGrade(m1Perc);
          }

          const Ci1 = safeInt(s.MajorDiscipline1TotalCreditMax);
          const Gi1 = safeInt(m1Grade?.gradePoint ?? 0);

          const Cps1 = Ci1 * Gi1;

          // const m1OverallPass =   m1TheoryPass && isPass(m1TotalObt, s.MajorDiscipline1TotalMax);

          const m1OverallPass = isPass(m1TotalObt, s.MajorDiscipline1TotalMax);

          // ======================
          // MAJOR 2
          // ======================

          const m2TheoryObt = safeInt(s.MajorDiscipline2Paper1Obtained);

          const m2TheoryMax = safeInt(s.MajorDiscipline2Paper1Max);

          // const m2TheoryPass = isPass(m2TheoryObt, m2TheoryMax);

          const m2Cia = safeInt(s.MajorDiscipline2CiaObtained);

          const m2TotalObt = m2TheoryObt + m2Cia;

          const m2GradeObt = m2TheoryObt + m2Cia;
          const m2GradeMax = m2TheoryMax + safeInt(s.MajorDiscipline2CiaMax);

          let m2Grade;
          let m2Perc;

          if (isAbsent([s.MajorDiscipline2Paper1Obtained])) {
            m2Grade = getGrade("A");
            m2Perc = 0;
          } else {
            // m2Perc = m2TheoryPass ? percent(m2GradeObt, m2GradeMax) : 0;
            m2Perc = percent(m2GradeObt, m2GradeMax);
            m2Grade = getGrade(m2Perc);
          }

          const Ci2 = safeInt(s.MajorDiscipline2TotalCreditMax);
          const Gi2 = safeInt(m2Grade?.gradePoint ?? 0);

          const Cps2 = Ci2 * Gi2;

          // const m2OverallPass = m2TheoryPass && isPass(m2TotalObt, s.MajorDiscipline2TotalMax);
          const m2OverallPass = isPass(m2TotalObt, s.MajorDiscipline2TotalMax);

          // ======================
          // MAJOR 3
          // ======================
          const m3TheoryObt = safeInt(s.MajorDiscipline3Paper1Obtained);

          const m3TheoryMax = safeInt(s.MajorDiscipline3Paper1Max);

          // const m3TheoryPass = isPass(m3TheoryObt, m3TheoryMax);

          const m3Cia = safeInt(s.MajorDiscipline3CiaObtained);
          const m3TotalObt = m3TheoryObt + m3Cia;

          const m3GradeObt = m3TheoryObt + m3Cia;
          const m3GradeMax = m3TheoryMax + safeInt(s.MajorDiscipline3CiaMax);

          let m3Grade;
          let m3Perc;

          if (isAbsent([s.MajorDiscipline3Paper1Obtained])) {
            m3Grade = getGrade("A");
            m3Perc = 0;
          } else {
            // m3Perc = m3TheoryPass ? percent(m3GradeObt, m3GradeMax) : 0;
            m3Perc = percent(m3GradeObt, m3GradeMax);
            m3Grade = getGrade(m3Perc);
          }
          const Ci3 = safeInt(s.MajorDiscipline3TotalCreditMax);
          const Gi3 = safeInt(m3Grade?.gradePoint ?? 0);

          const Cps3 = Ci3 * Gi3;

          // const m3OverallPass =  m3TheoryPass && isPass(m3TotalObt, s.MajorDiscipline3TotalMax);

          const m3OverallPass = isPass(m3TotalObt, s.MajorDiscipline3TotalMax);

          // ======================
          // MINOR
          // ======================

          // const minorTheoryPass = isPass(
          //   s.MinorDisciplinePaperObtained,
          //   s.MinorDisciplinePaperMax
          // );

          const minorObt = total([
            safeInt(s.MinorDisciplinePaperObtained),
            safeInt(s.MinorDisciplineCiaObtained),
          ]);

          const minorMax = total([
            safeInt(s.MinorDisciplinePaperMax),
            safeInt(s.MinorDisciplineCiaMax),
          ]);

          let minorGrade;
          let minorPerc;

          if (isAbsent([s.MinorDisciplinePaperObtained])) {
            minorGrade = getGrade("A");
            minorPerc = 0;
          } else {
            // minorPerc = minorTheoryPass ? percent(minorObt, minorMax) : 0;
            minorPerc = percent(minorObt, minorMax);
            minorGrade = getGrade(minorPerc);
          }

          const CiMi = safeInt(s.MinorDisciplineCreditMax);
          const GiMi = safeInt(minorGrade?.gradePoint ?? 0);

          const CpsMi = CiMi * GiMi;

          // const minorPass =  minorTheoryPass && isPass(minorObt, minorMax);

          const minorPass = isPass(minorObt, minorMax);

          // ===========================
          // OVER ALL MARKS OBTAINED
          // ===========================
          const OverAllMarksObtained = total([
            safeInt(m1TotalObt),
            safeInt(m2TotalObt),
            safeInt(m3TotalObt),
            safeInt(minorObt),
          ]);

          // ===========================
          // DETENTION RULES FOR RESULT
          // ===========================

          const m1Status = isAbsent([s.MajorDiscipline1Paper1Obtained])
            ? "Ab"
            : m1OverallPass && m1Grade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";

          const m2Status = isAbsent([s.MajorDiscipline2Paper1Obtained])
            ? "Ab"
            : m2OverallPass && m2Grade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";
          const m3Status = isAbsent([s.MajorDiscipline3Paper1Obtained])
            ? "Ab"
            : m3OverallPass && m3Grade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";
          const minorStatus = isAbsent([s.MinorDisciplinePaperObtained])
            ? "Ab"
            : minorPass && minorGrade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";

          // -------------------------
          // NORMALIZE STATUSES
          // -------------------------
          const statuses = [m1Status, m2Status, m3Status, minorStatus].filter(
            Boolean,
          ); // handles missing Major3 safely

          // -------------------------
          // COUNTS
          // -------------------------
          const failOnlyCount = statuses.filter((s) =>
            ["FAIL", "Ab"].includes(s),
          ).length;

          const hasAbsent = statuses.includes("Ab");

          const allAbsent =
            statuses.length > 0 && statuses.every((s) => s === "Ab");

          const hasUFM =
            statuses.includes("UFM") ||
            [
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline3Paper1Obtained,
              s.MinorDisciplinePaperObtained,
            ].some((v) => v === "UF");

          // -------------------------
          // FINAL RESULT LOGIC
          // -------------------------
          let Result;

          if (hasUFM) {
            Result = "UFM";
          } else if (allAbsent) {
            Result = "ABSENT";
          } else if (failOnlyCount === 0 && !hasAbsent) {
            Result = "Promoted (P)";
          } else if (failOnlyCount <= 2) {
            Result = "Eligible for Second Examination (Provisionally Promoted)";
          } else {
            Result = "Semester Back (Provisionally Promoted)";
          }

          const Sgpa = Number(
            total([Cps1, Cps2, Cps3, CpsMi]) / total([Ci1, Ci2, Ci3, CiMi]),
          ).toFixed(2);

          // ======================
          // FINAL RESULT OBJECT
          // ======================
          const finalResult = {
            //Major 1
            MajorDiscipline1TheoryObtained: m1TheoryObt,
            MajorDiscipline1TotalObtained: m1TotalObt,
            MajorDiscipline1Percentage: m1Perc,
            MajorDiscipline1GradePoint: m1Grade?.gradePoint ?? 0,
            MajorDiscipline1LetterGrade: m1Grade?.letterGrade,
            MajorDiscipline1Classisfication: m1Grade?.classisfication,
            Major1Status: m1Status,

            //Major 2
            MajorDiscipline2TheoryObtained: m2TheoryObt,
            MajorDiscipline2TotalObtained: m2TotalObt,
            MajorDiscipline2Percentage: m2Perc,
            MajorDiscipline2GradePoint: m2Grade?.gradePoint ?? 0,
            MajorDiscipline2LetterGrade: m2Grade?.letterGrade,
            MajorDiscipline2Classisfication: m2Grade?.classisfication,
            Major2Status: m2Status,

            //Major 3
            MajorDiscipline3TheoryObtained: m3TheoryObt,
            MajorDiscipline3CIAObtained: s.MajorDiscipline3CiaObtained,
            MajorDiscipline3TotalObtained: m3TotalObt,
            MajorDiscipline3Percentage: m3Perc,
            MajorDiscipline3GradePoint: m3Grade?.gradePoint ?? 0,
            MajorDiscipline3LetterGrade: m3Grade?.letterGrade,
            MajorDiscipline3Classisfication: m3Grade?.classisfication,
            Major3Status: m3Status,

            //Minor
            MinorDisciplineTheoryObtained: s.MinorDisciplinePaperObtained,
            MinorDisciplineCIAObtained: s.MinorDisciplineCiaObtained,
            MinorDisciplineTotalObtained: minorObt,
            MinorPercentage: minorPerc,
            MinorGradePoint: minorGrade?.gradePoint ?? 0,
            MinorDisciplineLetterGrade: minorGrade?.letterGrade,
            MinorDisciplineClassisfication: minorGrade?.classisfication,
            MinorStatus: minorStatus,

            Skill: s.Skill,

            OverAllSemMarks: OverAllMarksObtained,
            OverAllResult: Result,
            Major1Cps: Cps1,
            Major2Cps: Cps2,
            Major3Cps: Cps3,
            MinorCps: CpsMi,
            TotalCpsObtained: total([Cps1, Cps2, Cps3, CpsMi]),
            TotalCi: total([Ci1, Ci2, Ci3, CiMi]),
            TotalSgpa: Sgpa,
            TotalGeadeObtained: getGrade(Number(Sgpa * 10))?.letterGrade ?? "",
            TotalGradePoints: getGrade(Number(Sgpa * 10))?.gradePoint ?? "",
            PDF: "PDF",
            RD: "MF001",
            DOR: aaj(),
          };

          bulkOps.push({
            updateOne: {
              filter: { _id: s._id },
              // update: { $set: { ...updateFields, ...finalResult } },
              update: { $set: { ...finalResult } },
            },
          });

          reportRows.push({
            EnrolmentNumber: s.EnrolmentNumber,
            RollNumber: s.RollNumber,
            ...finalResult,
          });
        }

        if (bulkOps.length) await collection.bulkWrite(bulkOps);

        // ======================
        // EXCEL EXPORT
        // ======================
        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(reportRows);
        XLSX.utils.book_append_sheet(workbook, worksheet, "ResultReport");

        const buffer = XLSX.write(workbook, {
          bookType: "xlsx",
          type: "buffer",
        });

        res.setHeader(
          "Content-Disposition",
          "attachment; filename=ResultReport.xlsx",
        );
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );

        return res.send(buffer);
      }
    } catch (err) {
      console.error("MakeResult Error:", err);
      return res.status(500).json({
        status: "Error",
        message: "Internal Server Error",
      });
    } finally {
      await client.close();
    }
  };

  //====================================================================================
  //============= DETAILS FOR MARKS MODIFICATION AND DISCEPLINE (MAJOR/MINOR)===========
  //====================================================================================

  static getdetailsNep = async (req, res) => {
    const myobj = req.body;

    const client = new MongoClient(URL);

    await client.connect();

    const database = client.db("NepUG");

    const query = {
      Session: myobj.session,
      RollNumber: parseInt(myobj.RN),
      PDF: "PDF",
    };

    const data = await database
      .collection(myobj?.SEM?.DB_CL + "_RESULT")
      .findOne(query);

    if (!data) {
      return res.status(401).json({
        status: "Fail",
        message: "Record Not Found! Report to System Manager please....",
      });
    }

    const forProf = (myobj?.SEM?.DB_CL).slice(0, 3);

    const ProfileData = await database
      .collection(forProf + "_PROFILE")
      .findOne({ EnrolmentNumber: data.EnrolmentNumber, PDF: "PDF" });

    const newData = {
      ...data,
      ...ProfileData,
    };

    if (data) {
      res.status(200).send({
        status: "sucess",
        data: newData,
      });
    } else {
      res.status(200).send({
        status: "Fail",
        message: "Credentials are mismatch",
      });
    }
  };

  //============================================================
  //============MARKS MODIFICATION==============================
  //============================================================

  static ModifyNepMarks = async (req, res) => {
    const myobj = req.body;

    const { SEM, ...rest } = myobj;

    const person = [rest];

    const client = new MongoClient(URL);

    await client.connect();

    const database = client.db("NepUG");

    const masterDB = client.db("NEP");

    const gradingSystem = await masterDB
      .collection("GradeSystem")
      .find({})
      .toArray();

    // console.log("Grade Value", gradingSystem)
    const query = {
      Session: myobj.Session,
      RollNumber: myobj.RollNumber,
      PDF: "PDF",
    };

    const collection = database.collection(myobj?.SEM?.DB_CL + "_RESULT");

    const student = await collection.findOne(query);

    if (student) {
      if (!(myobj?.PRG_CODE === "PRE008")) {
        // ======================
        // HELPER FUNCTIONS
        // ======================
        const safeInt = (v) => (v != null && !isNaN(v) ? Number(v) : 0);

        const total = (arr) => arr.map(safeInt).reduce((a, b) => a + b, 0);

        const calc40 = (max) => Math.round(safeInt(max) * 0.4);

        const isPass = (obt, max) => safeInt(obt) >= calc40(max);

        const aaj = () => {
          const date = new Date();
          const day = String(date.getDate()).padStart(2, "0");
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const year = date.getFullYear();
          const formattedDate = `${day}/${month}/${year}`;
          return formattedDate;
        };

        const roundData = (rdc) => {
          const v = Number(rdc.slice(-1));
          return "MM00" + (v + 1);
        };

        // const invalidNumber = (obt, max) => (obt>=max?"AA":obt)

        const percent = (obt, max) =>
          safeInt(max) === 0
            ? 0
            : Number(((safeInt(obt) / safeInt(max)) * 100).toFixed(2));

        const isAbsent = (arr) =>
          arr.every(
            (v) => v === "AA",
            // || safeInt(v) === 0
          );

        const isAnyAbsent = (arr) => arr.some((v) => v === "AA");

        const getGrade = (p) => {
          if (p === "A") {
            return (
              gradingSystem.find(
                (g) =>
                  g.percentageMarksMin === "A" && g.percentageMarksMax === "A",
              ) || null
            );
          } else {
            return (
              gradingSystem.find(
                (g) =>
                  p >= Number(g.percentageMarksMin) &&
                  p < Number(g.percentageMarksMax),
              ) || null
            );
          }
        };

        const getStatus = (theoryAbsent, practicalAbsent, overallPass) =>
          theoryAbsent || practicalAbsent
            ? "Ab"
            : overallPass
              ? "PASS"
              : "FAIL";

        // ======================
        // BULK + REPORT
        // ======================
        const bulkOps = [];
        const reportRows = [];

        // ======================
        // PROCESS STUDENTS
        // ======================
        for (const s of person) {
          // const updateFields = {};

          // ======================
          // MAJOR 1
          // ======================

          const m1TheoryObt = total([
            s.MajorDiscipline1Paper1Obtained,
            s.MajorDiscipline1Paper2Obtained,
            s.MajorDiscipline1Paper3Obtained,
          ]);

          const m1TheoryMax = total([
            s.MajorDiscipline1Paper1Max,
            s.MajorDiscipline1Paper2Max,
            s.MajorDiscipline1Paper3Max,
          ]);

          const m1Cia = safeInt(s.MajorDiscipline1CiaObtained);

          const m1TotalObt = total([m1TheoryObt, m1Cia]);

          const m1TotalMax = total([m1TheoryMax, s.MajorDiscipline1CiaMax]);

          const m1hasPractical = safeInt(s.MajorDiscipline1PracticalMax) > 0;

          const m1Practical = safeInt(s.MajorDiscipline1PracticalObtained);

          const m1PracticalAbsent =
            m1hasPractical && s.MajorDiscipline1PracticalObtained === "AA";

          const m1GradeObt = total([m1TheoryObt, m1Cia, m1Practical]);

          const m1GradeMax = total([
            m1TheoryMax,
            s.MajorDiscipline1CiaMax,
            s.MajorDiscipline1PracticalMax,
          ]);

          // ---- outputs ----
          let m1OverallPass = false;
          let m1Perc = 0;
          let m1Grade = null;

          // ======================
          // STEP 1: ABSENT
          // ======================
          if (
            isAnyAbsent([
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline1Paper2Obtained,
              s.MajorDiscipline1Paper3Obtained,
            ]) ||
            m1PracticalAbsent
          ) {
            m1OverallPass = false;
            m1Perc = 0;
            m1Grade = getGrade("A"); // Absent grade
          }
          // ======================
          // STEP 2: PRACTICAL FAIL
          // ======================
          else if (
            m1hasPractical &&
            !isPass(
              s.MajorDiscipline1PracticalObtained,
              s.MajorDiscipline1PracticalMax,
            )
          ) {
            m1OverallPass = false;
            m1Perc = 0;
            m1Grade = getGrade(0);
          }
          // ======================
          // STEP 3: THEORY FAIL
          // ======================
          else if (!isPass(m1TotalObt, m1TotalMax)) {
            m1OverallPass = false;
            m1Perc = 0;
            m1Grade = getGrade(0);
          }
          // ======================
          // STEP 4: PASS
          // ======================
          else {
            m1OverallPass = true;
            m1Perc = percent(m1GradeObt, m1GradeMax);
            m1Grade = getGrade(m1Perc);
          }
          // ======================
          // CPS
          // ======================
          const Ci1 = safeInt(s.MajorDiscipline1TotalCreditMax);
          const Gi1 = safeInt(m1Grade?.gradePoint ?? 0);
          const Cps1 = Ci1 * Gi1;

          // ======================
          // MAJOR 2
          // ======================

          const m2TheoryObt = total([
            s.MajorDiscipline2Paper1Obtained,
            s.MajorDiscipline2Paper2Obtained,
            s.MajorDiscipline2Paper3Obtained,
          ]);

          const m2TheoryMax = total([
            s.MajorDiscipline2Paper1Max,
            s.MajorDiscipline2Paper2Max,
            s.MajorDiscipline2Paper3Max,
          ]);

          const m2Cia = safeInt(s.MajorDiscipline2CiaObtained);

          const m2TotalObt = total([m2TheoryObt, m2Cia]);

          const m2TotalMax = total([m2TheoryMax, s.MajorDiscipline2CiaMax]);

          const m2hasPractical = safeInt(s.MajorDiscipline2PracticalMax) > 0;

          const m2Practical = safeInt(s.MajorDiscipline2PracticalObtained);

          const m2PracticalAbsent =
            m2hasPractical && s.MajorDiscipline2PracticalObtained === "AA";

          const m2GradeObt = total([m2TheoryObt, m2Cia, m2Practical]);

          const m2GradeMax = total([
            m2TheoryMax,
            s.MajorDiscipline2CiaMax,
            s.MajorDiscipline2PracticalMax,
          ]);

          // ---- outputs ----
          let m2OverallPass = false;
          let m2Perc = 0;
          let m2Grade = null;

          // ======================
          // STEP 1: ABSENT
          // ======================
          if (
            isAnyAbsent([
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline2Paper2Obtained,
              s.MajorDiscipline2Paper3Obtained,
            ]) ||
            m2PracticalAbsent
          ) {
            m2OverallPass = false;
            m2Perc = 0;
            m2Grade = getGrade("A"); // Absent grade
          }
          // ======================
          // STEP 2: PRACTICAL FAIL
          // ======================
          else if (
            m2hasPractical &&
            !isPass(
              s.MajorDiscipline2PracticalObtained,
              s.MajorDiscipline2PracticalMax,
            )
          ) {
            m2OverallPass = false;
            m2Perc = 0;
            m2Grade = getGrade(0);
          }
          // ======================
          // STEP 3: THEORY FAIL
          // ======================
          else if (!isPass(m2TotalObt, m2TotalMax)) {
            m2OverallPass = false;
            m2Perc = 0;
            m2Grade = getGrade(0);
          }
          // ======================
          // STEP 4: PASS
          // ======================
          else {
            m2OverallPass = true;
            m2Perc = percent(m2GradeObt, m2GradeMax);
            m2Grade = getGrade(m2Perc);
          }
          // ======================
          // CPS
          // ======================
          const Ci2 = safeInt(s.MajorDiscipline2TotalCreditMax);
          const Gi2 = safeInt(m2Grade?.gradePoint ?? 0);
          const Cps2 = Ci2 * Gi2;

          // ======================
          // MINOR
          // ======================

          const minorObt = safeInt(s.MinorDisciplinePaperObtained);

          const minorMax = safeInt(s.MinorDisciplinePaperMax);

          const minorCia = safeInt(s.MinorDisciplineCiaObtained);

          const minorTotalObt = total([minorObt, minorCia]);

          const minorTotalMax = total([minorMax, s.MinorDisciplineCiaMax]);

          const minorHasPractical = safeInt(s.MinorDisciplinePracticalMax) > 0;

          const minorPractical = safeInt(s.MinorDisciplinePracticalObtained);

          const minorPracticalAbsent =
            minorHasPractical && s.MinorDisciplinePracticalObtained === "AA";

          const minorGradeObt = total([
            s.MinorDisciplinePaperObtained,
            s.MinorDisciplineCiaObtained,
            s.MinorDisciplinePracticalObtained,
          ]);

          const minorGradeMax = total([
            s.MinorDisciplinePaperMax,
            s.MinorDisciplineCiaMax,
            s.MinorDisciplinePracticalMax,
          ]);

          // ---- outputs ----
          let minorPass = false;
          let minorPerc = 0;
          let minorGrade = null;

          // ======================
          // STEP 1: ABSENT
          // ======================
          if (
            isAnyAbsent([s.MinorDisciplinePaperObtained]) ||
            minorPracticalAbsent
          ) {
            minorPass = false;
            minorPerc = 0;
            minorGrade = getGrade("A"); // Absent grade
          }
          // ======================
          // STEP 2: PRACTICAL FAIL
          // ======================
          else if (
            minorHasPractical &&
            !isPass(minorPractical, s.MinorDisciplinePracticalMax)
          ) {
            minorPass = false;
            minorPerc = 0;
            minorGrade = getGrade(0);
          }
          // ======================
          // STEP 3: THEORY FAIL
          // ======================
          else if (!isPass(minorTotalObt, minorTotalMax)) {
            minorPass = false;
            minorPerc = 0;
            minorGrade = getGrade(0);
          }
          // ======================
          // STEP 4: PASS
          // ======================
          else {
            minorPass = true;
            minorPerc = percent(minorGradeObt, minorGradeMax);
            minorGrade = getGrade(minorPerc);
          }
          // ======================
          // CPS
          // ======================
          const CiMi = safeInt(s.MinorDisciplineTotalCreditMax);
          const GiMi = safeInt(minorGrade?.gradePoint ?? 0);
          const CpsMi = CiMi * GiMi;

          // ===========================
          // OVER ALL MARKS OBTAINED
          // ===========================
          const OverAllMarksObtained = total([
            m1GradeObt,
            m2GradeObt,
            minorGradeObt,
          ]);

          // ===========================
          // DETENTION RULES FOR RESULT
          // ===========================

          const m1TheoryAbsent = isAnyAbsent([
            s.MajorDiscipline1Paper1Obtained,
            s.MajorDiscipline1Paper2Obtained,
            s.MajorDiscipline1Paper3Obtained,
          ]);

          const m2TheoryAbsent = isAnyAbsent([
            s.MajorDiscipline2Paper1Obtained,
            s.MajorDiscipline2Paper2Obtained,
            s.MajorDiscipline2Paper3Obtained,
          ]);

          const minorTheoryAbsent = isAnyAbsent([
            s.MinorDisciplinePaperObtained,
          ]);

          const m1Status = getStatus(
            m1TheoryAbsent,
            m1PracticalAbsent,
            m1OverallPass,
          );
          const m2Status = getStatus(
            m2TheoryAbsent,
            m2PracticalAbsent,
            m2OverallPass,
          );
          const minorStatus = getStatus(
            minorTheoryAbsent,
            minorPracticalAbsent,
            minorPass,
          );

          // -------------------------
          // NORMALIZE STATUSES
          // -------------------------
          const statuses = [m1Status, m2Status, minorStatus].filter(Boolean); // handles missing Major3 safely

          // -------------------------
          // COUNTS
          // -------------------------
          const failOnlyCount = statuses.filter((s) =>
            ["FAIL", "Ab"].includes(s),
          ).length;

          const hasAbsent = statuses.includes("Ab");

          const allAbsent =
            statuses.length > 0 && statuses.every((s) => s === "Ab");

          const hasUFM =
            statuses.includes("UFM") ||
            [
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline1Paper2Obtained,
              s.MajorDiscipline1Paper3Obtained,
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline2Paper2Obtained,
              s.MajorDiscipline2Paper3Obtained,
              s.MajorDiscipline3Paper1Obtained,
              s.MajorDiscipline3Paper2Obtained,
              s.MajorDiscipline3Paper3Obtained,
              s.MinorDisciplinePaperObtained,
            ].some((v) => v === "UF");

          const hasDET =
            statuses.includes("DET") ||
            [
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline1Paper2Obtained,
              s.MajorDiscipline1Paper3Obtained,
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline2Paper2Obtained,
              s.MajorDiscipline2Paper3Obtained,
              s.MajorDiscipline3Paper1Obtained,
              s.MajorDiscipline3Paper2Obtained,
              s.MajorDiscipline3Paper3Obtained,
              s.MinorDisciplinePaperObtained,
            ].some((v) => v === "DET");

          // -------------------------
          // FINAL RESULT LOGIC
          // -------------------------
          let Result;

          if (hasUFM) {
            Result = "UFM";
          } else if (hasDET) {
            Result = "Detained";
          } else if (allAbsent) {
            Result = "ABSENT";
          } else if (failOnlyCount === 0 && !hasAbsent) {
            Result = "Promoted (P)";
          } else if (failOnlyCount <= 1) {
            Result = "Eligible for Second Examination (Provisionally Promoted)";
          } else {
            Result = "Semester Back (Provisionally Promoted)";
          }

          const Sgpa = Number(
            total([Cps1, Cps2, CpsMi]) / total([Ci1, Ci2, CiMi]),
          ).toFixed(2);

          // ======================
          // FINAL RESULT OBJECT
          // ======================
          const finalResult = {
            // ======================
            // MAJOR 1
            // ======================
            MajorDiscipline1TheoryObtained: m1TheoryObt,
            MajorDiscipline1TotalObtained: m1GradeObt,
            MajorDiscipline1Percentage: m1Perc,
            MajorDiscipline1GradePoint: m1Grade?.gradePoint ?? 0,
            MajorDiscipline1LetterGrade: m1Grade?.letterGrade,
            MajorDiscipline1Classisfication: m1Grade?.classisfication,
            Major1Status: m1Status,
            Major1Cps: Cps1,
            // PracticalMajor1: !s.MajorDiscipline1PracticalObtained? "Absent":( isAbsent([s.MajorDiscipline1PracticalObtained])
            //   ? "Absent"
            //   : "Present"),

            // ======================
            // MAJOR 2
            // ======================
            MajorDiscipline2TheoryObtained: m2TheoryObt,
            MajorDiscipline2TotalObtained: m2GradeObt,
            MajorDiscipline2Percentage: m2Perc,
            MajorDiscipline2GradePoint: m2Grade?.gradePoint ?? 0,
            MajorDiscipline2LetterGrade: m2Grade?.letterGrade,
            MajorDiscipline2Classisfication: m2Grade?.classisfication,
            Major2Status: m2Status,
            Major2Cps: Cps2,

            // ======================
            // MINOR
            // ======================
            MinorDisciplineTotalObtained: minorGradeObt,
            MinorPercentage: minorPerc,
            MinorGradePoint: minorGrade?.gradePoint ?? 0,
            MinorDisciplineLetterGrade: minorGrade?.letterGrade,
            MinorDisciplineClassisfication: minorGrade?.classisfication,
            MinorStatus: minorStatus,
            MinorCps: CpsMi,

            // ======================
            // OVERALL
            // ======================
            Skill: s.Skill,
            OverAllSemMarks: OverAllMarksObtained,
            OverAllResult: Result,
            TotalCpsObtained: total([Cps1, Cps2, CpsMi]),
            TotalCi: total([Ci1, Ci2, CiMi]),
            TotalSgpa: Sgpa,
            TotalGeadeObtained: getGrade(Number(Sgpa * 10))?.letterGrade ?? "",
            TotalGradePoints: getGrade(Number(Sgpa * 10))?.gradePoint ?? "",
            Remarks: "GRADING SYSTEM @40%",
            PDF: "PDF",
            RD: roundData(s.RD),
            DOR: s.DOR,
            DOM: aaj(),
          };

          // OLD RECORD UPDATE
          bulkOps.push({
            updateMany: {
              filter: {
                RollNumber: s.RollNumber,
                Session: s.Session,
                PDF: "PDF", // 🔥 current final record only
              },
              update: {
                $set: { PDF: "---" },
              },
            },
          });

          const { _id, ...oldStudentData } = student;

          //Remove unwanted fields before insert

          const fieldsToRemove = [
            "Program",
            "FormNumber",
            "CuetRollNumber",
            "ProgrameName",
            "Unit",
            "Name",
            "FatherName",
            "MotherName",
            "ABCIdNumber",
            "Gender",
            "SocialCategory",
            "AdharNumber",
            "DateofBirth",
            "YearOfAdmission",
          ];

          const removeFields = (obj, fields) => {
            fields.forEach((field) => delete obj[field]);
            return obj;
          };

          removeFields(oldStudentData, fieldsToRemove);
          removeFields(s, fieldsToRemove);

          //extra safety

          delete oldStudentData._id;
          delete s._id;
          delete finalResult._id;

          // INSERT NEW REVISED RESULT
          bulkOps.push({
            insertOne: {
              document: {
                _id: new ObjectId(),
                ...oldStudentData,
                ...s,
                ...finalResult,
                PDF: "PDF",
              },
            },
          });

          reportRows.push({
            EnrolmentNumber: s.EnrolmentNumber,
            RollNumber: s.RollNumber,
            ...finalResult,
          });
        }

        try {
          if (bulkOps.length) {
            const result = await collection.bulkWrite(bulkOps, {
              ordered: true, // 🔥 better
            });

            // 🔥 YAHI PAR ADD KARNA HAI
            if (req.query.export === "excel") {
              if (!reportRows.length) {
                return res.status(200).json({
                  message: "No data to export",
                });
              }

              const workbook = XLSX.utils.book_new();
              const worksheet = XLSX.utils.json_to_sheet(reportRows);
              XLSX.utils.book_append_sheet(workbook, worksheet, "ResultReport");

              const buffer = XLSX.write(workbook, {
                bookType: "xlsx",
                type: "buffer",
              });

              res.setHeader(
                "Content-Disposition",
                "attachment; filename=ResultReport.xlsx",
              );
              res.setHeader(
                "Content-Type",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
              );

              return res.send(buffer);
            }

            // 🔥 NORMAL JSON RESPONSE
            return res.status(200).json({
              status: "success",
              message: "Modification Done",
              inserted: result.insertedCount,
              modified: result.modifiedCount,
            });
          }

          return res.status(200).send("No operations");
        } catch (error) {
          console.log(error);
        }
      }

      // ======================================================================================================
      // BCOM RESULT CALCULATION START FROM HERE
      // =======================================================================================================
      else {
        // ======================
        // HELPER FUNCTIONS
        // ======================
        const safeInt = (v) => (v != null && !isNaN(v) ? Number(v) : 0);

        const total = (arr) => arr.map(safeInt).reduce((a, b) => a + b, 0);

        const calc40 = (max) => Math.round(safeInt(max) * 0.4);

        const isPass = (obt, max) => safeInt(obt) >= calc40(max);

        const percent = (obt, max) =>
          safeInt(max) === 0
            ? 0
            : Math.round((safeInt(obt) / safeInt(max)) * 100);

        // const isAbsent = (arr) => arr.map(safeInt).every((v) => v === 0);

        const aaj = () => {
          const date = new Date();
          const day = String(date.getDate()).padStart(2, "0");
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const year = date.getFullYear();
          const formattedDate = `${day}/${month}/${year}`;
          return formattedDate;
        };

        const roundData = (rdc) => {
          const v = Number(rdc.slice(-1));
          return "MM00" + (v + 1);
        };

        const isAbsent = (arr) =>
          arr.every((v) => v === "AA" || safeInt(v) === 0);

        const getGrade = (p) => {
          if (p === "A") {
            return (
              gradingSystem.find(
                (g) =>
                  g.percentageMarksMin === "A" && g.percentageMarksMax === "A",
              ) || null
            );
          } else {
            return (
              gradingSystem.find(
                (g) =>
                  p >= Number(g.percentageMarksMin) &&
                  p < Number(g.percentageMarksMax),
              ) || null
            );
          }
        };

        // ======================
        // BULK + REPORT
        // ======================
        const bulkOps = [];
        const reportRows = [];

        // ======================
        // PROCESS STUDENTS
        // ======================
        for (const s of person) {
          // const updateFields = {};

          // ======================
          // MAJOR 1
          // ======================

          const m1TheoryObt = safeInt(s.MajorDiscipline1Paper1Obtained);

          const m1TheoryMax = safeInt(s.MajorDiscipline1Paper1Max);

          // const m1TheoryPass = isPass(m1TheoryObt, m1TheoryMax);

          const m1Cia = safeInt(s.MajorDiscipline1CiaObtained);

          const m1TotalObt = m1TheoryObt + m1Cia;

          const m1GradeObt = m1TheoryObt + m1Cia;
          const m1GradeMax = m1TheoryMax + safeInt(s.MajorDiscipline1CiaMax);

          let m1Grade;
          let m1Perc;

          if (isAbsent([s.MajorDiscipline1Paper1Obtained])) {
            m1Grade = getGrade("A");
            m1Perc = 0;
          } else {
            // m1Perc = m1TheoryPass ? percent(m1GradeObt, m1GradeMax) : 0;
            m1Perc = percent(m1GradeObt, m1GradeMax);
            m1Grade = getGrade(m1Perc);
          }

          const Ci1 = safeInt(s.MajorDiscipline1TotalCreditMax);
          const Gi1 = safeInt(m1Grade?.gradePoint ?? 0);

          const Cps1 = Ci1 * Gi1;

          // const m1OverallPass =   m1TheoryPass && isPass(m1TotalObt, s.MajorDiscipline1TotalMax);

          const m1OverallPass = isPass(m1TotalObt, s.MajorDiscipline1TotalMax);

          // ======================
          // MAJOR 2
          // ======================

          const m2TheoryObt = safeInt(s.MajorDiscipline2Paper1Obtained);

          const m2TheoryMax = safeInt(s.MajorDiscipline2Paper1Max);

          // const m2TheoryPass = isPass(m2TheoryObt, m2TheoryMax);

          const m2Cia = safeInt(s.MajorDiscipline2CiaObtained);

          const m2TotalObt = m2TheoryObt + m2Cia;

          const m2GradeObt = m2TheoryObt + m2Cia;
          const m2GradeMax = m2TheoryMax + safeInt(s.MajorDiscipline2CiaMax);

          let m2Grade;
          let m2Perc;

          if (isAbsent([s.MajorDiscipline2Paper1Obtained])) {
            m2Grade = getGrade("A");
            m2Perc = 0;
          } else {
            // m2Perc = m2TheoryPass ? percent(m2GradeObt, m2GradeMax) : 0;
            m2Perc = percent(m2GradeObt, m2GradeMax);
            m2Grade = getGrade(m2Perc);
          }

          const Ci2 = safeInt(s.MajorDiscipline2TotalCreditMax);
          const Gi2 = safeInt(m2Grade?.gradePoint ?? 0);

          const Cps2 = Ci2 * Gi2;

          // const m2OverallPass = m2TheoryPass && isPass(m2TotalObt, s.MajorDiscipline2TotalMax);
          const m2OverallPass = isPass(m2TotalObt, s.MajorDiscipline2TotalMax);

          // ======================
          // MAJOR 3
          // ======================
          const m3TheoryObt = safeInt(s.MajorDiscipline3Paper1Obtained);

          const m3TheoryMax = safeInt(s.MajorDiscipline3Paper1Max);

          // const m3TheoryPass = isPass(m3TheoryObt, m3TheoryMax);

          const m3Cia = safeInt(s.MajorDiscipline3CiaObtained);
          const m3TotalObt = m3TheoryObt + m3Cia;

          const m3GradeObt = m3TheoryObt + m3Cia;
          const m3GradeMax = m3TheoryMax + safeInt(s.MajorDiscipline3CiaMax);

          let m3Grade;
          let m3Perc;

          if (isAbsent([s.MajorDiscipline3Paper1Obtained])) {
            m3Grade = getGrade("A");
            m3Perc = 0;
          } else {
            // m3Perc = m3TheoryPass ? percent(m3GradeObt, m3GradeMax) : 0;
            m3Perc = percent(m3GradeObt, m3GradeMax);
            m3Grade = getGrade(m3Perc);
          }
          const Ci3 = safeInt(s.MajorDiscipline3TotalCreditMax);
          const Gi3 = safeInt(m3Grade?.gradePoint ?? 0);

          const Cps3 = Ci3 * Gi3;

          // const m3OverallPass =  m3TheoryPass && isPass(m3TotalObt, s.MajorDiscipline3TotalMax);

          const m3OverallPass = isPass(m3TotalObt, s.MajorDiscipline3TotalMax);

          // ======================
          // MINOR
          // ======================

          // const minorTheoryPass = isPass(
          //   s.MinorDisciplinePaperObtained,
          //   s.MinorDisciplinePaperMax
          // );

          const minorObt = total([
            safeInt(s.MinorDisciplinePaperObtained),
            safeInt(s.MinorDisciplineCiaObtained),
          ]);

          const minorMax = total([
            safeInt(s.MinorDisciplinePaperMax),
            safeInt(s.MinorDisciplineCiaMax),
          ]);

          let minorGrade;
          let minorPerc;

          if (isAbsent([s.MinorDisciplinePaperObtained])) {
            minorGrade = getGrade("A");
            minorPerc = 0;
          } else {
            // minorPerc = minorTheoryPass ? percent(minorObt, minorMax) : 0;
            minorPerc = percent(minorObt, minorMax);
            minorGrade = getGrade(minorPerc);
          }

          const CiMi = safeInt(s.MinorDisciplineCreditMax);
          const GiMi = safeInt(minorGrade?.gradePoint ?? 0);

          const CpsMi = CiMi * GiMi;

          // const minorPass =  minorTheoryPass && isPass(minorObt, minorMax);

          const minorPass = isPass(minorObt, minorMax);

          // ===========================
          // OVER ALL MARKS OBTAINED
          // ===========================
          const OverAllMarksObtained = total([
            safeInt(m1TotalObt),
            safeInt(m2TotalObt),
            safeInt(m3TotalObt),
            safeInt(minorObt),
          ]);

          // ===========================
          // DETENTION RULES FOR RESULT
          // ===========================

          const m1Status = isAbsent([s.MajorDiscipline1Paper1Obtained])
            ? "Ab"
            : m1OverallPass && m1Grade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";

          const m2Status = isAbsent([s.MajorDiscipline2Paper1Obtained])
            ? "Ab"
            : m2OverallPass && m2Grade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";
          const m3Status = isAbsent([s.MajorDiscipline3Paper1Obtained])
            ? "Ab"
            : m3OverallPass && m3Grade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";
          const minorStatus = isAbsent([s.MinorDisciplinePaperObtained])
            ? "Ab"
            : minorPass && minorGrade?.classisfication !== "Failed"
              ? "PASS"
              : "FAIL";

          // -------------------------
          // NORMALIZE STATUSES
          // -------------------------
          const statuses = [m1Status, m2Status, m3Status, minorStatus].filter(
            Boolean,
          ); // handles missing Major3 safely

          // -------------------------
          // COUNTS
          // -------------------------
          const failOnlyCount = statuses.filter((s) =>
            ["FAIL", "Ab"].includes(s),
          ).length;

          const hasAbsent = statuses.includes("Ab");

          const allAbsent =
            statuses.length > 0 && statuses.every((s) => s === "Ab");

          const hasUFM =
            statuses.includes("UFM") ||
            [
              s.MajorDiscipline1Paper1Obtained,
              s.MajorDiscipline2Paper1Obtained,
              s.MajorDiscipline3Paper1Obtained,
              s.MinorDisciplinePaperObtained,
            ].some((v) => v === "UF");

          // -------------------------
          // FINAL RESULT LOGIC
          // -------------------------
          let Result;

          if (hasUFM) {
            Result = "UFM";
          } else if (allAbsent) {
            Result = "ABSENT";
          } else if (failOnlyCount === 0 && !hasAbsent) {
            Result = "Promoted (P)";
          } else if (failOnlyCount <= 2) {
            Result = "Eligible for Second Examination (Provisionally Promoted)";
          } else {
            Result = "Semester Back (Provisionally Promoted)";
          }

          const Sgpa = Number(
            total([Cps1, Cps2, Cps3, CpsMi]) / total([Ci1, Ci2, Ci3, CiMi]),
          ).toFixed(2);

          // ======================
          // FINAL RESULT OBJECT
          // ======================
          const finalResult = {
            //Major 1
            MajorDiscipline1TheoryObtained: m1TheoryObt,
            MajorDiscipline1TotalObtained: m1TotalObt,
            MajorDiscipline1Percentage: m1Perc,
            MajorDiscipline1GradePoint: m1Grade?.gradePoint ?? 0,
            MajorDiscipline1LetterGrade: m1Grade?.letterGrade,
            MajorDiscipline1Classisfication: m1Grade?.classisfication,
            Major1Status: m1Status,

            //Major 2
            MajorDiscipline2TheoryObtained: m2TheoryObt,
            MajorDiscipline2TotalObtained: m2TotalObt,
            MajorDiscipline2Percentage: m2Perc,
            MajorDiscipline2GradePoint: m2Grade?.gradePoint ?? 0,
            MajorDiscipline2LetterGrade: m2Grade?.letterGrade,
            MajorDiscipline2Classisfication: m2Grade?.classisfication,
            Major2Status: m2Status,

            //Major 3
            MajorDiscipline3TheoryObtained: m3TheoryObt,
            MajorDiscipline3CIAObtained: s.MajorDiscipline3CiaObtained,
            MajorDiscipline3TotalObtained: m3TotalObt,
            MajorDiscipline3Percentage: m3Perc,
            MajorDiscipline3GradePoint: m3Grade?.gradePoint ?? 0,
            MajorDiscipline3LetterGrade: m3Grade?.letterGrade,
            MajorDiscipline3Classisfication: m3Grade?.classisfication,
            Major3Status: m3Status,

            //Minor
            MinorDisciplineTheoryObtained: s.MinorDisciplinePaperObtained,
            MinorDisciplineCIAObtained: s.MinorDisciplineCiaObtained,
            MinorDisciplineTotalObtained: minorObt,
            MinorPercentage: minorPerc,
            MinorGradePoint: minorGrade?.gradePoint ?? 0,
            MinorDisciplineLetterGrade: minorGrade?.letterGrade,
            MinorDisciplineClassisfication: minorGrade?.classisfication,
            MinorStatus: minorStatus,

            Skill: s.Skill,

            OverAllSemMarks: OverAllMarksObtained,
            OverAllResult: Result,
            Major1Cps: Cps1,
            Major2Cps: Cps2,
            Major3Cps: Cps3,
            MinorCps: CpsMi,
            TotalCpsObtained: total([Cps1, Cps2, Cps3, CpsMi]),
            TotalCi: total([Ci1, Ci2, Ci3, CiMi]),
            TotalSgpa: Sgpa,
            TotalGeadeObtained: getGrade(Number(Sgpa * 10))?.letterGrade ?? "",
            TotalGradePoints: getGrade(Number(Sgpa * 10))?.gradePoint ?? "",
            PDF: "PDF",
            RD: roundData(s.RD),
            DOR: s.DOR,
            DOM: aaj(),
          };

          // OLD RECORD UPDATE
          bulkOps.push({
            updateMany: {
              filter: {
                RollNumber: s.RollNumber,
                Session: s.Session,
                PDF: "PDF",
              },
              update: {
                $set: { PDF: "---" },
              },
            },
          });

          // INSERT NEW REVISED RESULT
          const { _id, ...oldStudentData } = student;

          // extra safety
          delete oldStudentData._id;
          delete s._id;
          delete finalResult._id;

          //Remove unwanted fields before insert

          const fieldsToRemove = [
            "Program",
            "FormNumber",
            "CuetRollNumber",
            "ProgrameName",
            "Unit",
            "Name",
            "FatherName",
            "MotherName",
            "ABCIdNumber",
            "Gender",
            "SocialCategory",
            "AdharNumber",
            "DateofBirth",
            "YearOfAdmission",
          ];

          const removeFields = (obj, fields) => {
            fields.forEach((field) => delete obj[field]);
            return obj;
          };

          removeFields(oldStudentData, fieldsToRemove);
          removeFields(s, fieldsToRemove);

          bulkOps.push({
            insertOne: {
              document: {
                _id: new ObjectId(), // ✅ new unique id
                ...oldStudentData,
                ...s,
                ...finalResult,
                PDF: "PDF", // 🔥 FINAL OVERRIDE
              },
            },
          });

          reportRows.push({
            EnrolmentNumber: s.EnrolmentNumber,
            RollNumber: s.RollNumber,
            ...finalResult,
          });
        }

        try {
          if (bulkOps.length) {
            const result = await collection.bulkWrite(bulkOps, {
              ordered: true, // 🔥 better
            });

            // 🔥 YAHI PAR ADD KARNA HAI
            if (req.query.export === "excel") {
              if (!reportRows.length) {
                return res.status(200).json({
                  message: "No data to export",
                });
              }

              const workbook = XLSX.utils.book_new();
              const worksheet = XLSX.utils.json_to_sheet(reportRows);
              XLSX.utils.book_append_sheet(workbook, worksheet, "ResultReport");

              const buffer = XLSX.write(workbook, {
                bookType: "xlsx",
                type: "buffer",
              });

              res.setHeader(
                "Content-Disposition",
                "attachment; filename=ResultReport.xlsx",
              );
              res.setHeader(
                "Content-Type",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
              );

              return res.send(buffer);
            }

            // 🔥 NORMAL JSON RESPONSE
            return res.status(200).json({
              status: "success",
              message: "Modification Done",
              inserted: result.insertedCount,
              modified: result.modifiedCount,
            });
          }

          return res.status(200).send("No operations");
        } catch (error) {
          console.log(error);
        }
      }
    } else {
      return res.status(200).json({
        status: "Fail",
        message: "Student Not Found...",
      });
    }
  };

  static getAllDescipline = async (req, res) => {
    const myobj = req.body;
    const client = new MongoClient(URL);
    await client.connect();
    const database = client.db("NEP");
    const data = await database
      .collection("Discipline")
      .find({
        PRG_CODE: myobj.PRG,
        DB_CL: myobj.semester.DB_CL,
        // session: myobj.session,
      })
      .toArray();
    res.status(200).send({
      data,
    });
  };

  static SubjectModify = async (req, res) => {
    try {
      // -----------------------------
      // BASIC DATE INFO
      // -----------------------------
      const date = new Date();
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      const formattedDate = `${day}/${month}/${year}`;

      // -----------------------------
      // REAL Programe
      // -----------------------------

      const myobj = req.body;

      const client = new MongoClient(URL);
      await client.connect();

      const database = client.db("NepUG");
      const collection = database.collection(myobj.SEM.DB_CL + "_RESULT");

      const database1 = client.db("NEP");

      // 🔥 ONLY DISCIPLINE DETAILS
      const disciplineDetails = await database1
        .collection("DiciplineDetails")
        .find({})
        .toArray();

      // 🔍 Candidate
      const candidate = await collection.findOne({
        RollNumber: myobj.RollNumber,
        PDF: "PDF",
      });

      if (!candidate) {
        return res.status(404).send("Candidate not found");
      }

      // -----------------------------
      // 🔥 SUBJECT KEYS
      // -----------------------------
      const subjectKeys = Object.keys(myobj).filter(
        (k) => !["SEM", "RollNumber"].includes(k),
      );

      // -----------------------------
      // 🧹 CLONE + REMOVE OLD FIELDS
      // -----------------------------
      const updatedCandidate = { ...candidate };

      delete updatedCandidate._id;

      subjectKeys.forEach((key) => {
        Object.keys(updatedCandidate).forEach((field) => {
          if (field.startsWith(key)) {
            delete updatedCandidate[field];
          }
        });
      });

      updatedCandidate.OverAllResult = "Nil";
      updatedCandidate.OverAllSemMarks = 0;

      //=========================================
      //Adding of Max and Obtained Fields
      //==========================================

      // -----------------------------
      // 🔥 HELPERS
      // -----------------------------
      const getType = (key) => {
        if (key.startsWith("Major")) return "Major";
        if (key.startsWith("Minor")) return "Minor";
        return null;
      };

      const normalize = (v) => v?.trim().toUpperCase();

      // -----------------------------
      // 🔥 MAPPING (CORE ENGINE)
      // -----------------------------
      const mapping = {
        Major: {
          papers: ["Major1Max", "Major2Max", "Major3Max"],
          cia: "MajorCiaMax",
          practical: "MajorPracticleMax",
          total: "MajorTotalMax",
          credit: "MajorTotalCreditMax",
        },
        Minor: {
          papers: ["Minor1Max"],
          cia: "Minor1CiaMax",
          practical: "Minor1PracticleMax",
          total: "MinorTotalMax",
          credit: "MinorCreditMax",
        },
      };

      // -----------------------------
      // 🚀 MAIN LOOP
      // -----------------------------
      for (const key of subjectKeys) {
        const dsp = myobj[key];
        const type = getType(key);

        if (!dsp || !type) continue;

        // console.log("👉 Processing:", key, dsp, type);

        // 🔍 FIND DISCIPLINE DETAILS
        const details = disciplineDetails.find(
          (d) => normalize(d.DISCIPLINE) === normalize(dsp),
        );

        if (!details) {
          console.log("❌ No details found for:", dsp);
          continue;
        }
      }

      const remarksArr = []; // 🔥 collect all remarks

      for (const key of subjectKeys) {
        const dsp = myobj[key];
        const type = getType(key); // Major / Minor

        if (!dsp || !type) continue;

        const details = disciplineDetails.find(
          (d) => normalize(d.DISCIPLINE) === normalize(dsp),
        );

        if (!details) continue;

        // 🎯 ADD REMARK
        remarksArr.push(
          `Subject Changed for ${key} to ${dsp} on ${formattedDate}`,
        );

        const map = mapping[type];

        // -----------------------------
        // 🎯 PAPERS LOOP
        // -----------------------------
        map.papers.forEach((field, index) => {
          if (details[field] !== undefined) {
            let base = "";

            // ✅ Minor fix
            if (type === "Minor") {
              base = `${key}Paper`;
            } else {
              base = `${key}Paper${index + 1}`;
            }

            // MAX
            updatedCandidate[`${base}Max`] = details[field];

            // OBTAINED
            updatedCandidate[`${base}Obtained`] = 0;
          }
        });
        // -----------------------------
        // 🎯 CIA
        // -----------------------------
        if (map.cia && details[map.cia] !== undefined) {
          const base = `${key}Cia`;

          updatedCandidate[`${base}Max`] = details[map.cia];
          updatedCandidate[`${base}Obtained`] = 0;
        }

        // -----------------------------
        // 🎯 PRACTICAL
        // -----------------------------
        if (map.practical && details[map.practical] !== undefined) {
          const base = `${key}Practical`;

          updatedCandidate[`${base}Max`] = details[map.practical];
          updatedCandidate[`${base}Obtained`] = 0;
        }

        // -----------------------------
        // 🎯 TOTAL
        // -----------------------------
        if (map.total && details[map.total] !== undefined) {
          const base = `${key}Total`;

          updatedCandidate[`${base}Max`] = details[map.total];
          updatedCandidate[`${base}Obtained`] = 0;
        }

        // -----------------------------
        // 🎯 CREDIT (optional: usually no obtained)
        // -----------------------------
        if (map.credit && details[map.credit] !== undefined) {
          updatedCandidate[`${key}TotalCreditMax`] = details[map.credit];
        }
      }
      // -----------------------------
      // 🎯 FINAL REMARKS
      // -----------------------------
      if (remarksArr.length) {
        updatedCandidate.Remarks = remarksArr.join("\n");
      }

      //================================================
      //========Updating Papers Names=========
      //================================================
      const papers = await database1
        .collection("PaperDetails")
        .find({})
        .toArray();

      for (const key of subjectKeys) {
        const dsp = myobj[key];
        const type = getType(key); // Major / Minor

        if (!dsp || !type) continue;

        // 🎯 store subject
        updatedCandidate[key] = dsp;

        // 🎯 filter + sort papers (important)
        const relatedPapers = papers
          .filter(
            (p) =>
              normalize(p.DISCIPLINE) === normalize(dsp) &&
              normalize(p.CBCS_CATEGORY) === normalize(type),
          )
          .sort((a, b) => Number(a.PaperCode) - Number(b.PaperCode));

        if (!relatedPapers.length) continue;

        // -----------------------------
        // 🚀 LOOP
        // -----------------------------
        for (const p of relatedPapers) {
          const code = Number(p.PaperCode);
          let base = "";

          // 🎯 PAPERS
          if (type === "Minor") {
            if (code === 0) base = `${key}Paper`; // Minor
          } else {
            if (code >= 1 && code <= 3) {
              base = `${key}Paper${code}`; // Major
            }
          }

          // 🎯 CIA
          if (code === 4 || code === 7) {
            base = `${key}Cia`;
          }

          // 🎯 PRACTICAL
          if (code === 5 || code === 6) {
            base = `${key}Practical`;
          }

          if (!base) continue;

          // -----------------------------
          // 🎯 COURSE NAME
          // -----------------------------
          updatedCandidate[base] = p.COURSE_NAME;

          // -----------------------------
          // 🔥 CREDIT LOGIC (NEW ADD)
          // -----------------------------
          if (p.MAXIMUM_CREDIT !== undefined) {
            updatedCandidate[`${base}CreditMax`] = Number(
              p.MAXIMUM_CREDIT || 0,
            );
          }
        }
      }

      // console.log("✅ Updated Candidate:", updatedCandidate);

      // OLD record update
      await collection.updateOne(
        { RollNumber: myobj.RollNumber, PDF: "PDF" },
        { $set: { PDF: "---" } },
      );

      // NEW record insert
      await collection.insertOne({
        RollNumber: myobj.RollNumber,
        ...updatedCandidate,
        createdAt: formattedDate,
      });

      // -----------------------------
      // 📤 RESPONSE
      // -----------------------------
      res.send({
        status: "OK",
        message: "Subjects updated successfully (Mapping आधारित)",
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  };

  static makeTranscript = async (req, res) => {
    const myobj = req.body;
    // console.log("Values ", myobj)
    const client = new MongoClient(URL);
    await client.connect();
    const database = client.db("NepUG");
    const collection = database.collection(myobj.sem.DB_CL + "_RESULT");

    const student = await collection
      .find({
        PDF: "PDF",
      })
      .toArray();
    console.log("Students are", student);
    if (myobj) {
      return res.status(200).json({
        status: "success",
        message: "Transcript Generated Successfully",
      });
    }
  };

  static getProfile = async (req, res) => {
    const myobj = req.body;

    const client = new MongoClient(URL);

    await client.connect();

    const database = client.db("COURSES");

    const CourseDetails = await database
      .collection("COURSE_DETAILS")
      .find({
        PRG_CODE: myobj.PRG,
      })
      .toArray();

    const StudentProfile = await client
      .db("NepUG")
      .collection(CourseDetails[0].DB_CL.toString().slice(0, 3) + "_PROFILE")
      .findOne({
        EnrolmentNumber: myobj.enroll,
        PDF: "PDF",
      });

    // Agar profile nahi mili
    if (!StudentProfile) {
      return res.status(404).json({
        status: "Fail",
        message: "Student Not Found...",
      });
    }

    const ln = CourseDetails.length;

    // Sare Roll Numbers StudentProfile me add kar do
    for (let i = 0; i < ln; i++) {
      const student = await client
        .db("NepUG")
        .collection(CourseDetails[i].DB_CL + "_RESULT")
        .findOne(
          {
            EnrolmentNumber: myobj.enroll,
            PDF: "PDF",
          },
          {
            projection: {
              RollNumber: 1,
              _id: 0,
            },
          },
        );

      // Agar RollNumber mila
      if (student?.RollNumber) {
        StudentProfile[`RN${i + 1}`] = student.RollNumber;
      }
    }

    // console.log("Profile of Candidate is ", StudentProfile);

    return res.status(200).json({
      status: "success",
      message: "Profile Fetched Successfully",
      data: StudentProfile,
    });
  };

  // // ============================================================
  // // CONTROLLER
  // // ============================================================

  // static updateProfile = async (req, res) => {
  //   // ==========================================================
  //   // BASIC DATE INFO
  //   // ==========================================================

  //   const date = new Date();

  //   const day = String(date.getDate()).padStart(2, "0");

  //   const month = String(date.getMonth() + 1).padStart(2, "0");

  //   const year = date.getFullYear();

  //   const documentDate = `${day}_${month}_${year}`;

  //   const createdDate = `${day}/${month}/${year}`;

  //   const timeStamp = `${date.getHours()}_${date.getMinutes()}_${date.getSeconds()}_${date.getMilliseconds()}`;

  //   try {
  //     // ========================================================
  //     // STRING -> OBJECT
  //     // ========================================================

  //     const candidate = JSON.parse(req.body.candidate);

  //     delete candidate._id;

  //     Object.keys(candidate).forEach((key) => {
  //       if (key.startsWith("RN")) {
  //         delete candidate[key];
  //       }
  //     });

  //     // ========================================================
  //     // PROGRAM LABEL
  //     // ========================================================

  //     const labelMap = {
  //       PRE006: "BAN",
  //       PRE007: "BSN",
  //       PRE008: "BCN",
  //     };

  //     // ========================================================
  //     // PHOTO
  //     // ========================================================

  //     if (req.files && req.files.photo && req.files.photo.length > 0) {
  //       const file = req.files.photo[0];

  //       // ----------------------------------------
  //       // PHOTO FOLDER
  //       // ----------------------------------------

  //       const photoFolder = path.join(
  //         "/media/acc_inc/B/SMS/Photo",

  //         String(candidate.ProgrameName),

  //         String(candidate.YearOfAdmission),
  //       );

  //       fs.mkdirSync(photoFolder, {
  //         recursive: true,
  //       });

  //       // ----------------------------------------
  //       // FIXED PHOTO NAME
  //       // ----------------------------------------

  //       const photoFileName = candidate.EnrolmentNumber.toUpperCase() + ".jpg";

  //       const finalPhotoPath = path.join(photoFolder, photoFileName);

  //       // ----------------------------------------
  //       // SAVE PHOTO
  //       // ----------------------------------------

  //       fs.writeFileSync(finalPhotoPath, file.buffer);
  //     }

  //     // ========================================================
  //     // PHOTO SUPPORTING DOCUMENT
  //     // ========================================================
  //     //
  //     // IMPORTANT:
  //     //
  //     // This is completely separate from
  //     // CandidatureDocument.
  //     //
  //     // Frontend field:
  //     //
  //     // PhotoSupportingDocument
  //     //
  //     // MongoDB field:
  //     //
  //     // candidate.PhotoSupportingDocument
  //     //
  //     // ========================================================

  //     if (
  //       req.files &&
  //       req.files.PhotoSupportingDocument &&
  //       req.files.PhotoSupportingDocument.length > 0
  //     ) {
  //       const file = req.files.PhotoSupportingDocument[0];

  //       // ----------------------------------------
  //       // PHOTO DOCUMENT FOLDER
  //       // ----------------------------------------

  //       const folderPath = path.join(
  //         "/media/acc_inc/B/SMS/Documents",

  //         candidate.EnrolmentNumber,

  //         "PhotoChange",
  //       );

  //       fs.mkdirSync(folderPath, {
  //         recursive: true,
  //       });

  //       // ----------------------------------------
  //       // ORIGINAL EXTENSION
  //       // ----------------------------------------

  //       const ext = path.extname(file.originalname).toLowerCase();

  //       // ----------------------------------------
  //       // UNIQUE FILE NAME
  //       // ----------------------------------------

  //       const fileName = `PhotoChange_${documentDate}_${timeStamp}${ext}`;

  //       const finalPath = path.join(folderPath, fileName);

  //       // ----------------------------------------
  //       // SAVE
  //       // ----------------------------------------

  //       fs.writeFileSync(finalPath, file.buffer);

  //       // ----------------------------------------
  //       // MONGODB FIELD
  //       // ----------------------------------------

  //       candidate.PhotoSupportingDocument = path
  //         .join(
  //           "/Documents",
  //           candidate.EnrolmentNumber,
  //           "PhotoChange",
  //           fileName,
  //         )
  //         .replace(/\\/g, "/");
  //     }

  //     // ========================================================
  //     // CANDIDATURE STATUS DOCUMENT
  //     // ========================================================
  //     //
  //     // This remains completely separate.
  //     //
  //     // Frontend field:
  //     //
  //     // Candidature
  //     //
  //     // MongoDB field:
  //     //
  //     // CandidatureDocument
  //     //
  //     // ========================================================

  //     if (
  //       req.files &&
  //       req.files.Candidature &&
  //       req.files.Candidature.length > 0
  //     ) {
  //       const file = req.files.Candidature[0];

  //       // ----------------------------------------
  //       // CANDIDATURE FOLDER
  //       // ----------------------------------------

  //       const folderPath = path.join(
  //         "/media/acc_inc/B/SMS/Documents",

  //         candidate.EnrolmentNumber,

  //         "Candidature",
  //       );

  //       fs.mkdirSync(folderPath, {
  //         recursive: true,
  //       });

  //       // ----------------------------------------
  //       // ORIGINAL EXTENSION
  //       // ----------------------------------------

  //       const ext = path.extname(file.originalname).toLowerCase();

  //       // ----------------------------------------
  //       // UNIQUE FILE NAME
  //       // ----------------------------------------

  //       const fileName = `Candidature_${documentDate}_${timeStamp}${ext}`;

  //       const finalPath = path.join(folderPath, fileName);

  //       // ----------------------------------------
  //       // SAVE
  //       // ----------------------------------------

  //       fs.writeFileSync(finalPath, file.buffer);

  //       // ----------------------------------------
  //       // MONGODB FIELD
  //       // ----------------------------------------

  //       candidate.CandidatureDocument = path
  //         .join(
  //           "/Documents",
  //           candidate.EnrolmentNumber,
  //           "Candidature",
  //           fileName,
  //         )
  //         .replace(/\\/g, "/");
  //     }

  //     // ========================================================
  //     // MONGODB
  //     // ========================================================

  //     const client = new MongoClient(URL);

  //     await client.connect();

  //     try {
  //       const database = client.db("NepUG");

  //       const collection = database.collection(
  //         labelMap[candidate.PRG_CODE] + "_PROFILE",
  //       );

  //       // ======================================================
  //       // OLD RECORD INACTIVE
  //       // ======================================================

  //       await collection.updateOne(
  //         {
  //           EnrolmentNumber: candidate.EnrolmentNumber,

  //           PDF: "PDF",
  //         },

  //         {
  //           $set: {
  //             PDF: "---",
  //           },
  //         },
  //       );

  //       // ======================================================
  //       // NEW RECORD
  //       // ======================================================

  //       candidate.PDF = "PDF";

  //       candidate.DateOfModification = createdDate;

  //       // ======================================================
  //       // INSERT NEW RECORD
  //       // ======================================================

  //       await collection.insertOne(candidate);
  //     } finally {
  //       await client.close();
  //     }

  //     // ========================================================
  //     // SUCCESS
  //     // ========================================================

  //     res.send({
  //       status: "success",

  //       message: "Profile Updated Successfully",
  //     });
  //   } catch (error) {
  //     console.error("updateProfile error:", error);

  //     res.status(500).send({
  //       status: "failed",

  //       message: error.message || "Internal Server Error",
  //     });
  //   }
  // };

  // ============================================================
  // Update Profile And Documents
  // ============================================================

  static updateProfileAndDocuments = async (req, res) => {
    // ==========================================================
    // BASIC DATE / TIME
    // ==========================================================

    const date = new Date();

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    const documentDate = `${day}_${month}_${year}`;
    const createdDate = `${day}/${month}/${year}`;

    const timeStamp =
      `${date.getHours()}_` +
      `${date.getMinutes()}_` +
      `${date.getSeconds()}_` +
      `${date.getMilliseconds()}`;

    // ==========================================================
    // TYPE
    // ==========================================================

    const type = req.params.type;

    // ==========================================================
    // DATABASE CONFIGURATION
    // ==========================================================

    const databaseMap = {
      SST: {
        database: "SST",
        collection: "Profile",
      },

      MSC: {
        database: "MSC",
        collection: "Profile",
      },

      PRO: {
        database: "PRO",
        collection: "Profile",
      },

      "Bachelor of Arts": {
        database: "NepUG",
        collectionCode: "PRE006",
      },

      "Bachelor of Science": {
        database: "NepUG",
        collectionCode: "PRE007",
      },

      "Bachelor of Commerce": {
        database: "NepUG",
        collectionCode: "PRE008",
      },
    };

    const dbConfig = databaseMap[type];

    if (!dbConfig) {
      return res.status(200).send({
        status: "failed",
        message: "Invalid profile type.",
      });
    }

    try {
      // ========================================================
      // READ FORM DATA
      // ========================================================

      const candidate = JSON.parse(req.body.candidate);

      const originalCandidate = JSON.parse(req.body.originalCandidate || "{}");

      const documentInfo = JSON.parse(req.body.documentInfo || "[]");

      // ========================================================
      // BASIC VALIDATION
      // ========================================================

      if (!candidate.EnrolmentNumber) {
        return res.status(200).send({
          status: "failed",
          message: "EnrolmentNumber is required.",
        });
      }

      // ========================================================
      // COLLECTION SELECTION
      // ========================================================

      let collectionName = dbConfig.collection;

      if (dbConfig.collectionCode) {
        const labelMap = {
          PRE006: "BAN_PROFILE",
          PRE007: "BSN_PROFILE",
          PRE008: "BCN_PROFILE",
        };

        collectionName = labelMap[candidate.PRG_CODE];

        if (!collectionName || candidate.PRG_CODE !== dbConfig.collectionCode) {
          return res.status(200).send({
            status: "failed",
            message: "PRG_CODE does not match the selected profile type.",
          });
        }
      }

      // ========================================================
      // BASIC IDENTIFICATION
      // ========================================================

      const enrolmentNumber = String(candidate.EnrolmentNumber).toUpperCase();

      const yearOfAdmission = String(candidate.YearOfAdmission || "");

      // ========================================================
      // FILE ARRAYS
      // ========================================================

      const photoFile = req.files?.photo?.[0] || null;

      const supportingFiles = req.files?.supportingDocuments || [];

      // ========================================================
      // DOCUMENT INFO VALIDATION
      // ========================================================

      if (!Array.isArray(documentInfo)) {
        return res.status(200).send({
          status: "failed",
          message: "Invalid document information.",
        });
      }

      if (documentInfo.length !== supportingFiles.length) {
        return res.status(200).send({
          status: "failed",
          message:
            "Supporting document information does not match uploaded files.",
        });
      }

      // ========================================================
      // MONGODB CONNECTION
      // ========================================================

      const client = new MongoClient(URL);

      try {
        await client.connect();

        // ======================================================
        // SELECT DATABASE AND COLLECTION
        // ======================================================

        const database = client.db(dbConfig.database);

        const collection = database.collection(collectionName);

        // ======================================================
        // GET OLD ACTIVE PROFILE
        // ======================================================

        const oldCandidate = await collection.findOne({
          EnrolmentNumber: candidate.EnrolmentNumber,
          PDF: "PDF",
          // Candidature: "Active",
        });
        // console.log("Candidate Status", oldCandidate)
        // ======================================================
        // OLD PROFILE NOT FOUND
        // ======================================================

        if (!oldCandidate) {
          return res.status(200).send({
            status: "failed",
            message: "Active profile record not found.",
          });
        }

        // ======================================================
        // CREATE NEW PROFILE FROM OLD PROFILE
        // PRESERVE OLD DATA AND APPLY NEW CHANGES
        // ======================================================

        const newCandidate = {
          ...oldCandidate,
          ...candidate,
        };

        // ======================================================
        // REMOVE OLD MONGODB ID
        // ======================================================

        delete newCandidate._id;

        // ======================================================
        // PRESERVE OLD SUPPORTING DOCUMENTS
        // ======================================================

        let inheritedDocuments = [];

        if (Array.isArray(oldCandidate.SupportingDocuments)) {
          inheritedDocuments = oldCandidate.SupportingDocuments.map((doc) => ({
            ...doc,
          }));
        }

        // ======================================================
        // PRESERVE OLD PHOTO SUPPORTING DOCUMENT
        // ======================================================

        let photoSupportingDocument = oldCandidate.PhotoSupportingDocument;

        // ======================================================
        // PRESERVE OLD CANDIDATURE DOCUMENT
        // ======================================================

        let candidatureDocument = oldCandidate.CandidatureDocument;

        // ======================================================
        // CANDIDATURE ACTIVE
        //
        // If candidature becomes Active,
        // old candidature document should not be carried.
        // ======================================================

        if (candidate.Candidature === "Active") {
          candidatureDocument = undefined;

          delete newCandidate.CandidatureDocument;
        }

        // ======================================================
        // SAVE NEW PHOTO
        // ======================================================

        if (photoFile) {
          const photoFolder = path.join(
            "/media/acc_inc/B/SMS",
            type,
            "Photo",
            yearOfAdmission,
          );

          fs.mkdirSync(photoFolder, {
            recursive: true,
          });

          // ----------------------------------------------------
          // PHOTO NAME
          // ----------------------------------------------------

          const photoFileName = `${enrolmentNumber}.jpg`;

          // ----------------------------------------------------
          // FINAL PHOTO PATH
          // ----------------------------------------------------

          const finalPhotoPath = path.join(photoFolder, photoFileName);

          // ----------------------------------------------------
          // CONVERT PHOTO TO JPG
          // ----------------------------------------------------

          await sharp(photoFile.buffer)
            .jpeg({
              quality: 90,
            })
            .toFile(finalPhotoPath);
        }

        // ======================================================
        // PROCESS SUPPORTING DOCUMENTS
        // ======================================================

        for (let i = 0; i < supportingFiles.length; i++) {
          const file = supportingFiles[i];

          const info = documentInfo[i];

          const field = info.field;

          // ====================================================
          // VALIDATE FIELD
          // ====================================================

          if (!field) {
            continue;
          }

          // ====================================================
          // FILE EXTENSION
          // ====================================================

          const ext = path.extname(file.originalname).toLowerCase();

          // ====================================================
          // PHOTO SUPPORTING DOCUMENT
          // ====================================================

          if (field === "__PHOTO__") {
            const folderPath = path.join(
              "/media/acc_inc/B/SMS",
              type,
              "Documents",
              enrolmentNumber,
              "PhotoChange",
            );

            fs.mkdirSync(folderPath, {
              recursive: true,
            });

            // --------------------------------------------------
            // UNIQUE FILE NAME
            // --------------------------------------------------

            const fileName = `PhotoChange_${documentDate}_${timeStamp}_${i}${ext}`;

            const finalPath = path.join(folderPath, fileName);

            fs.writeFileSync(finalPath, file.buffer);

            // --------------------------------------------------
            // BROWSER PATH
            // --------------------------------------------------

            photoSupportingDocument = path
              .join(
                `/${type}`,
                "Documents",
                enrolmentNumber,
                "PhotoChange",
                fileName,
              )
              .replace(/\\/g, "/");

            continue;
          }

          // ====================================================
          // CANDIDATURE DOCUMENT
          // ====================================================

          if (field === "Candidature") {
            const folderPath = path.join(
              "/media/acc_inc/B/SMS",
              type,
              "Documents",
              enrolmentNumber,
              "Candidature",
            );

            fs.mkdirSync(folderPath, {
              recursive: true,
            });

            // --------------------------------------------------
            // UNIQUE FILE NAME
            // --------------------------------------------------

            const fileName = `Candidature_${documentDate}_${timeStamp}_${i}${ext}`;

            const finalPath = path.join(folderPath, fileName);

            fs.writeFileSync(finalPath, file.buffer);

            // --------------------------------------------------
            // BROWSER PATH
            // --------------------------------------------------

            candidatureDocument = path
              .join(
                `/${type}`,
                "Documents",
                enrolmentNumber,
                "Candidature",
                fileName,
              )
              .replace(/\\/g, "/");

            continue;
          }

          // ====================================================
          // NORMAL FIELD-WISE DOCUMENT
          //
          // Example:
          // Name
          // FatherName
          // MotherName
          // DOB
          // etc.
          // ====================================================

          const folderName = field.replace(/[^a-zA-Z0-9_-]/g, "_");

          const folderPath = path.join(
            "/media/acc_inc/B/SMS",
            type,
            "Documents",
            enrolmentNumber,
            folderName,
          );

          fs.mkdirSync(folderPath, {
            recursive: true,
          });

          // ----------------------------------------------------
          // UNIQUE FILE NAME
          // ----------------------------------------------------

          const fileName = `${folderName}_${documentDate}_${timeStamp}_${i}${ext}`;

          const finalPath = path.join(folderPath, fileName);

          fs.writeFileSync(finalPath, file.buffer);

          // ----------------------------------------------------
          // BROWSER PATH
          // ----------------------------------------------------

          const browserPath = path
            .join(
              `/${type}`,
              "Documents",
              enrolmentNumber,
              folderName,
              fileName,
            )
            .replace(/\\/g, "/");

          // ====================================================
          // APPEND NEW DOCUMENT
          // ====================================================

          inheritedDocuments.push({
            field: field,

            fileName: file.originalname,

            path: browserPath,

            Date: createdDate,
          });
        }

        // ======================================================
        // UPDATE PHOTO SUPPORTING DOCUMENT
        // ======================================================

        if (photoSupportingDocument) {
          newCandidate.PhotoSupportingDocument = photoSupportingDocument;
        }

        // ======================================================
        // UPDATE CANDIDATURE DOCUMENT
        // ======================================================

        if (candidatureDocument) {
          newCandidate.CandidatureDocument = candidatureDocument;
        }

        // ======================================================
        // PRESERVE + APPEND SUPPORTING DOCUMENTS
        // ======================================================

        if (inheritedDocuments.length > 0) {
          newCandidate.SupportingDocuments = inheritedDocuments;
        }

        // ======================================================
        // NEW PROFILE MUST BE ACTIVE
        // ======================================================

        newCandidate.PDF = "PDF";

        // ======================================================
        // NEW MODIFICATION DATE
        //
        // DateofCreation remains preserved from old record.
        // ======================================================

        newCandidate.DateOfModification = createdDate;

        // ======================================================
        // OLD PROFILE
        //
        // IMPORTANT:
        // Old record is NOT deleted.
        // Only PDF changes from PDF -> ---
        // ======================================================

        await collection.updateOne(
          {
            _id: oldCandidate._id,
            PDF: "PDF",
          },
          {
            $set: {
              PDF: "---",
            },
          },
        );

        // ======================================================
        // INSERT NEW PROFILE
        //
        // New _id will automatically be generated by MongoDB.
        // ======================================================

        await collection.insertOne(newCandidate);

        // ======================================================
        // SUCCESS
        // ======================================================

        return res.send({
          status: "success",
          message: "Profile data prepared successfully.",
        });
      } finally {
        // ======================================================
        // CLOSE MONGODB CONNECTION
        // ======================================================

        await client.close();
      }
    } catch (error) {
      // ========================================================
      // ERROR HANDLING
      // ========================================================

      console.error("updateProfileAndDocuments error:", error);

      return res.status(500).send({
        status: "failed",
        message: error.message || "Internal Server Error",
      });
    }
  };

  // ============================================================
  // Attendance Sheet API NEW
  // ============================================================

  static getAttendanceNep = async (req, res) => {
    const myobj = req.body;

    let client;

    try {
      client = new MongoClient(URL);
      await client.connect();

      // ============================================
      // COLLECTION NAMES
      // ============================================

      const profileCollection = myobj.sem.toString().slice(0, 3) + "_PROFILE";

      const resultCollection = myobj.sem + "_RESULT";

      const db = client.db("NepUG");

      // ============================================
      // SELECTED SESSION YEAR
      // Example: 2025-26 => 2025
      // ============================================

      const getSessionYear = (value) => {
        const match = String(value || "").match(/\d{4}/);
        return match ? Number(match[0]) : null;
      };

      const selectedSessionYear = getSessionYear(myobj.session);

      if (selectedSessionYear === null) {
        return res.status(200).send({
          message: "Invalid selected session",
        });
      }

      // ============================================
      // RESULT PROJECTION
      // ============================================

      const resultProjection = {
        _id: 0,
        EnrolmentNumber: 1,
        Session: 1,
        YearCategory: 1,
        RollNumber: 1,

        MajorDiscipline1: 1,
        MajorDiscipline2: 1,
        MajorDiscipline3: 1,

        MajorDiscipline1Practical: 1,
        MajorDiscipline2Practical: 1,
        MajorDiscipline3Practical: 1,

        MinorDiscipline: 1,
        MinorDisciplinePractical: 1,

        // Eligible Result Details
        OverAllResult: 1,
        Major1Status: 1,
        Major2Status: 1,
        Major3Status: 1,
        MinorStatus: 1,
      };

      // ============================================
      // PROFILE DATA
      // ============================================

      const ProfileData = await db
        .collection(profileCollection)
        .find({
          PDF: "PDF",
          Candidature: "Active",
          Unit: myobj.unit,
        })
        .toArray();

      // ============================================
      // RESULT DATA
      // ============================================

      let RollData = [];

      // ============================================
      // ATTENDANCE TYPE: ELIGIBLE
      // ============================================

      if (myobj.attendanceType === "Eligible") {
        // --------------------------------------------
        // ONLY FINAL PDF RECORDS
        // --------------------------------------------

        const AllResultData = await db
          .collection(resultCollection)
          .find(
            {
              PDF: "PDF",
            },
            {
              projection: resultProjection,
            },
          )
          .toArray();

        // --------------------------------------------
        // SELECTED SESSION TAK KE RECORDS
        // --------------------------------------------

        const PreviousSessionData = AllResultData.filter((result) => {
          const resultSessionYear = getSessionYear(result.Session);

          return (
            resultSessionYear !== null &&
            resultSessionYear <= selectedSessionYear
          );
        });

        // --------------------------------------------
        // SORT LATEST SESSION FIRST
        // --------------------------------------------

        PreviousSessionData.sort((a, b) => {
          return getSessionYear(b.Session) - getSessionYear(a.Session);
        });

        // --------------------------------------------
        // LATEST RESULT PER ENROLMENT NUMBER
        // --------------------------------------------

        const latestResultMap = new Map();

        PreviousSessionData.forEach((result) => {
          if (
            result.EnrolmentNumber &&
            !latestResultMap.has(result.EnrolmentNumber)
          ) {
            latestResultMap.set(result.EnrolmentNumber, result);
          }
        });

        // --------------------------------------------
        // ONLY LATEST ELIGIBLE RESULT
        // --------------------------------------------

        RollData = Array.from(latestResultMap.values()).filter(
          (result) =>
            result.OverAllResult ===
            "Eligible for Second Examination (Provisionally Promoted)",
        );
      }

      // ============================================
      // ATTENDANCE TYPE: EX-STUDENT
      // ============================================
      else if (myobj.attendanceType === "Ex-Student") {
        RollData = await db
          .collection(resultCollection)
          .find(
            {
              Session: myobj.session,
              YearCategory: "Ex-Student",
              PDF: "PDF",
            },
            {
              projection: resultProjection,
            },
          )
          .toArray();
      }

      // ============================================
      // ATTENDANCE TYPE: REGULAR
      // ============================================
      else {
        RollData = await db
          .collection(resultCollection)
          .find(
            {
              Session: myobj.session,
              YearCategory: "Regular Candidate",
              PDF: "PDF",
            },
            {
              projection: resultProjection,
            },
          )
          .toArray();
      }

      // ============================================
      // RESULT CONFIRMATION
      // ============================================

      // console.log("----------------------------------");
      // console.log("Attendance Type:", myobj.attendanceType);
      // console.log("Selected Session:", myobj.session);
      // console.log("Selected Session Year:", selectedSessionYear);
      // console.log("Profile Records:", ProfileData.length);
      // console.log("Result Records:", RollData.length);
      // console.log("----------------------------------");

      // ============================================
      // ROLL MAP
      // ENROLMENT NUMBER AS UNIQUE KEY
      // ============================================

      const rollMap = new Map();

      RollData.forEach((roll) => {
        if (roll.EnrolmentNumber && !rollMap.has(roll.EnrolmentNumber)) {
          rollMap.set(roll.EnrolmentNumber, roll);
        }
      });

      // ============================================
      // FINAL DATA
      // ============================================

      const FinalData = ProfileData.map((profile) => {
        // --------------------------------------------
        // MATCH RESULT WITH PROFILE
        // --------------------------------------------

        const rollInfo = rollMap.get(profile.EnrolmentNumber);

        if (!rollInfo) return null;

        // --------------------------------------------
        // MAXIMUM 7 YEARS VALIDITY CHECK
        // APPLICABLE TO ALL ATTENDANCE TYPES
        // --------------------------------------------

        const admissionYear = getSessionYear(profile.YearOfAdmission);

        if (admissionYear === null) return null;

        // Admission year is counted as year 1.
        // Example: Admission 2020
        // Valid years: 2020 to 2026

        const lastAllowedYear = admissionYear + 6;

        if (selectedSessionYear > lastAllowedYear) {
          return null;
        }

        // --------------------------------------------
        // FINAL STUDENT OBJECT
        // --------------------------------------------

        return {
          PRG_CODE: profile.PRG_CODE,
          ProgrameName: profile.ProgrameName,
          YearOfAdmission: profile.YearOfAdmission,

          EnrolmentNumber: profile.EnrolmentNumber,
          Name: profile.Name,
          FatherName: profile.FatherName,
          MotherName: profile.MotherName,

          ABCIdNumber: profile.ABCIdNumber,
          Candidature: profile.Candidature,

          Session: profile.Session,
          Unit: profile.Unit,

          RollNumber: rollInfo.RollNumber,

          Major1: rollInfo.MajorDiscipline1,
          Major2: rollInfo.MajorDiscipline2,

          MajorDiscipline1Practical: rollInfo.MajorDiscipline1Practical,

          MajorDiscipline2Practical: rollInfo.MajorDiscipline2Practical,

          ...(myobj.PRG === "PRE008" && {
            Major3: rollInfo.MajorDiscipline3 ?? "NA",

            MajorDiscipline3Practical: rollInfo.MajorDiscipline3Practical,
          }),

          Minor: rollInfo.MinorDiscipline,

          MinorDisciplinePractical: rollInfo.MinorDisciplinePractical,

          // --------------------------------------
          // ELIGIBLE RESULT DETAILS
          // --------------------------------------

          ...(myobj.attendanceType === "Eligible" && {
            ResultSession: rollInfo.Session,

            OverAllResult: rollInfo.OverAllResult,

            Major1Status: rollInfo.Major1Status,
            Major2Status: rollInfo.Major2Status,
            Major3Status: rollInfo.Major3Status,
            MinorStatus: rollInfo.MinorStatus,
          }),
        };
      }).filter((profile) => profile !== null);

      // ============================================
      // FINAL CONFIRMATION
      // ============================================

      // console.log("----------------------------------");
      // console.log("Final Attendance Data:", FinalData.length);
      // console.log("----------------------------------");

      // ============================================
      // RESPONSE
      // ============================================

      return res.status(200).send({
        message: "Attendance API is working fine",
        attendanceType: myobj.attendanceType,
        totalRecords: FinalData.length,
        FinalData,
      });
    } catch (error) {
      console.error("getAttendanceNep Error:", error);

      return res.status(500).send({
        message: "Error fetching attendance data",
        error: error.message,
      });
    } finally {
      if (client) await client.close();
    }
  };

  // ============================================================
  // Marksheet API
  // ============================================================

  static getNepMarksheet = async (req, res) => {
    const myobj = req.body;

    // console.log("first",myobj.rollno)
    const client = new MongoClient(URL);
    await client.connect();

    //================================
    // Criteria: All/Range/RollNumber
    //================================

    //=================
    //== RESULT DATA =
    //=================

    let query = { PDF: "PDF" };

    if (myobj.allcustom === "range") {
      query.RollNumber = { $gte: Number(myobj.RN1), $lte: Number(myobj.RN2) };
    } else if (myobj.allcustom === "rollno") {
      query.RollNumber = Number(myobj.rollno);
    }

    const RollData = await client
      .db("NepUG")
      .collection(myobj.sem + "_RESULT")
      .find(query, {
        projection: {
          _id: 0,
        },
      })
      .toArray();

    // console.log("Roll Data is ", RollData)

    //=================
    //== PROFILE DATA =
    //=================

    const ProfileData = await client
      .db("NepUG")
      .collection(myobj.sem.toString().slice(0, 3) + "_PROFILE")
      .find(
        { Session: myobj.session, PDF: "PDF", Candidature: "Active" },
        { projection: { _id: 0 } },
      )
      .toArray();

    let FinalData = [];

    if (RollData.length > 0) {
      RollData.map((roll) => {
        const profileInfo = ProfileData.find(
          (profile) => profile.EnrolmentNumber === roll.EnrolmentNumber,
        );

        FinalData.push({ ...roll, ...profileInfo });
      });
    }

    // console.log("Final Data for marksheet", FinalData)

    res.status(200).json({
      status: "success",
      message: "Nep Marksheet API is working fine",
      data: FinalData,
    });
  };

  static RegisteredStudentNEP = async (req, res) => {
    const { SEM, ...rest } = req.body;

    const myobj = { ...rest, ...JSON.parse(SEM) };

    const DbclCode = myobj.DB_CL.replace(/\d+$/, "_PROFILE");

    const client = new MongoClient(URL);
    await client.connect();

    const CoursesDB = client.db("COURSES");
    const CodeDB = client.db("CODE");
    const discipline = client.db("NEP");
    const paper = client.db("NEP");

    // -----------------------------
    // BASIC DATE INFO
    // -----------------------------
    const date = new Date();
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    const formattedDate = `${day}/${month}/${year}`;
    // const lastOfYear = String(year).slice(2);
    // const nextofYear = parseInt(lastOfYear) + 1;

    const PRG_CODE = myobj.PRG;

    // -----------------------------
    // READ EXCEL
    // -----------------------------
    const fileBuffer = req.file.buffer;
    const workbook = XLSX.read(fileBuffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);

    let wrongRows = [];
    let recordsToInsert = [];

    // -----------------------------
    // PROCESS EACH ROW
    // -----------------------------
    let program;

    const isPre008 = myobj.PRG === "PRE008"; // Check if the program is PRE008

    // -----------------------------
    // FOR BA/BSC/BCOM
    // -----------------------------

    for (const row of data) {
      //--------------
      //Discipline
      //-----------
      const disciplineMajor1 = await discipline
        .collection("Discipline")
        .findOne({ Number_Code: row.sb11, Semester: myobj.sem });
      const disciplineMajor2 = await discipline
        .collection("Discipline")
        .findOne({ Number_Code: row.sb12, Semester: myobj.sem });
      const disciplineMinor = await discipline
        .collection("Discipline")
        .findOne({ Number_Code: row.sb13, Semester: myobj.sem });

      //-------------------
      //Discipline Paper marks details
      //--------------------
      const disciplineMajor1Details = await discipline
        .collection("DiciplineDetails")
        .findOne({
          DISCIPLINE: disciplineMajor1?.DISCIPLINE,
          Semester: myobj.sem,
        });
      const disciplineMajor2Details = await discipline
        .collection("DiciplineDetails")
        .findOne({
          DISCIPLINE: disciplineMajor2?.DISCIPLINE,
          Semester: myobj.sem,
        });
      const disciplineMinorDetails = await discipline
        .collection("DiciplineDetails")
        .findOne({
          DISCIPLINE: disciplineMinor?.DISCIPLINE,
          Semester: myobj.sem,
        });

      //-------------
      //Major and Minor Papers of Major Minor Discipline
      //-----------

      const MajorDiscipline1 = await paper
        .collection("PaperDetails")
        .find({
          CBCS_CATEGORY: "MAJOR",
          String_Code: disciplineMajor1?.String_Code,
          Semester: myobj.sem,
        })
        .toArray();

      const paperMajorDiscipline1 =
        MajorDiscipline1?.filter((p) => {
          return p?.TYPE === "THEORY" && p?.COURSE_NAME !== "CIA";
        }) ?? [];

      const PracticalMajorDiscipline1 =
        MajorDiscipline1.filter((p) => p?.TYPE === "PRACTICAL") ?? [];

      const MajorDiscipline2 = await paper
        .collection("PaperDetails")
        .find({
          CBCS_CATEGORY: "MAJOR",
          String_Code: disciplineMajor2?.String_Code,
          Semester: myobj.sem,
        })
        .toArray();

      const paperMajorDiscipline2 =
        MajorDiscipline2?.filter((p) => {
          return p?.TYPE === "THEORY" && p?.COURSE_NAME !== "CIA";
        }) ?? [];

      const PracticalMajorDiscipline2 =
        MajorDiscipline2.filter((p) => p?.TYPE === "PRACTICAL") ?? [];

      const MinorDiscipline = await paper
        .collection("PaperDetails")
        .find({
          CBCS_CATEGORY: "MINOR",
          String_Code: disciplineMinor?.String_Code,
          Semester: myobj.sem,
        })
        .toArray();

      const paperMinorDiscipline =
        MinorDiscipline?.filter((p) => {
          return p?.TYPE === "THEORY" && p?.COURSE_NAME !== "CIA";
        }) ?? [];

      const PracticalMinorDiscipline =
        MinorDiscipline.filter((p) => p?.TYPE === "PRACTICAL") ?? [];

      // console.log("Paper", paperMajorDiscipline1)

      program = await CoursesDB.collection("COURSES").findOne({
        PRG_CODE: row.PRG_CODE,
        CourseNameCode: parseInt(row.cc),
        TYPE: "NEP",
      });

      //Regular or Ex
      const YearCat = row.cat === 1 ? "Regular Candidate" : "Ex-Student";

      // INSERT CLEAN DATA
      recordsToInsert.push({
        Result: {
          PRG_CODE: PRG_CODE,
          Session: myobj.session,
          EnrolmentNumber: row.en.toString(),
          RollNumber: row.rn,
          YearCategory: YearCat,

          //Discipline 1
          ...(disciplineMajor1?.DISCIPLINE && {
            MajorDiscipline1: disciplineMajor1.DISCIPLINE,
          }),
          ...(disciplineMajor1Details?.DISCIPLINE && {
            ...(disciplineMajor1Details?.MajorCiaMax != null && {
              MajorDiscipline1CiaMax: disciplineMajor1Details.MajorCiaMax,
            }),

            ...(disciplineMajor1Details?.MajorTotalMax != null && {
              MajorDiscipline1TotalMax: disciplineMajor1Details.MajorTotalMax,
            }),

            ...(disciplineMajor1Details?.MajorTotalCreditMax != null && {
              MajorDiscipline1TotalCreditMax:
                disciplineMajor1Details.MajorTotalCreditMax,
            }),
          }),

          //Discipline 1 Major Paper 1

          ...(paperMajorDiscipline1[0]?.COURSE_NAME != null && {
            MajorDiscipline1Paper1: paperMajorDiscipline1[0]?.COURSE_NAME,
            ...(disciplineMajor1Details?.Major1Max != null && {
              MajorDiscipline1Paper1Max: disciplineMajor1Details?.Major1Max,
            }),

            ...(disciplineMajor1Details?.Major1CreditMax != null && {
              MajorDiscipline1Paper1CreditMax:
                disciplineMajor1Details?.Major1CreditMax,
            }),
          }),

          //Discipline 1 Major Paper 2
          ...(paperMajorDiscipline1[1]?.COURSE_NAME != null && {
            MajorDiscipline1Paper2: paperMajorDiscipline1[1]?.COURSE_NAME,

            ...(disciplineMajor1Details?.Major2Max != null && {
              MajorDiscipline1Paper2Max: disciplineMajor1Details?.Major2Max,
            }),
            ...(disciplineMajor1Details?.Major2CreditMax != null && {
              MajorDiscipline1Paper2CreditMax:
                disciplineMajor1Details?.Major2CreditMax,
            }),
          }),

          //Discipline 1 Major Paper 3

          ...(paperMajorDiscipline1[2]?.COURSE_NAME != null && {
            MajorDiscipline1Paper3: paperMajorDiscipline1[2]?.COURSE_NAME,
            ...(disciplineMajor1Details?.Major3Max != null && {
              MajorDiscipline1Paper3Max: disciplineMajor1Details?.Major3Max,
            }),
            ...(disciplineMajor1Details?.Major3CreditMax != null && {
              MajorDiscipline1Paper3CreditMax:
                disciplineMajor1Details?.Major3CreditMax,
            }),
          }),

          //Discipline 1 Practical

          ...(PracticalMajorDiscipline1[0]?.COURSE_NAME != null && {
            MajorDiscipline1Practical:
              PracticalMajorDiscipline1[0]?.COURSE_NAME,
            ...(disciplineMajor1Details?.MajorPracticleMax != null && {
              MajorDiscipline1PracticalMax:
                disciplineMajor1Details?.MajorPracticleMax,
            }),
            ...(disciplineMajor1Details?.MajorPracticleCreditMax != null && {
              MajorDiscipline1PracticalCreditMax:
                disciplineMajor1Details?.MajorPracticleCreditMax,
            }),
          }),

          //Discipline 2
          ...(disciplineMajor2?.DISCIPLINE && {
            MajorDiscipline2: disciplineMajor2?.DISCIPLINE,
            ...(disciplineMajor2Details?.MajorCiaMax != null && {
              MajorDiscipline2CiaMax: disciplineMajor2Details?.MajorCiaMax,
            }),
            ...(disciplineMajor2Details?.MajorTotalMax != null && {
              MajorDiscipline2TotalMax: disciplineMajor2Details?.MajorTotalMax,
            }),
            ...(disciplineMajor2Details?.MajorTotalCreditMax != null && {
              MajorDiscipline2TotalCreditMax:
                disciplineMajor2Details?.MajorTotalCreditMax,
            }),
          }),

          //Discipline 2 Major Paper 1

          ...(paperMajorDiscipline2[0]?.COURSE_NAME && {
            MajorDiscipline2Paper1: paperMajorDiscipline2[0]?.COURSE_NAME,
            ...(disciplineMajor2Details?.Major1Max != null && {
              MajorDiscipline2Paper1Max: disciplineMajor2Details?.Major1Max,
            }),
            ...(disciplineMajor2Details?.Major1CreditMax != null && {
              MajorDiscipline2Paper1CreditMax:
                disciplineMajor2Details?.Major1CreditMax,
            }),
          }),

          //Discipline 2 Major Paper 2

          ...(paperMajorDiscipline2[1]?.COURSE_NAME && {
            MajorDiscipline2Paper2: paperMajorDiscipline2[1]?.COURSE_NAME,
            ...(disciplineMajor2Details?.Major2Max != null && {
              MajorDiscipline2Paper2Max: disciplineMajor2Details?.Major2Max,
            }),
            ...(disciplineMajor2Details?.Major2CreditMax != null && {
              MajorDiscipline2Paper2CreditMax:
                disciplineMajor2Details?.Major2CreditMax,
            }),
          }),

          //Discipline 2 Major Paper 3

          ...(paperMajorDiscipline2[2]?.COURSE_NAME && {
            MajorDiscipline2Paper3: paperMajorDiscipline2[2]?.COURSE_NAME,
            ...(disciplineMajor2Details?.Major3Max != null && {
              MajorDiscipline2Paper3Max: disciplineMajor2Details?.Major3Max,
            }),
            ...(disciplineMajor2Details?.Major3CreditMax != null && {
              MajorDiscipline2Paper3CreditMax:
                disciplineMajor2Details?.Major3CreditMax,
            }),
          }),

          //Discipline 2 Practical

          ...(PracticalMajorDiscipline2[0]?.COURSE_NAME != null && {
            MajorDiscipline2Practical:
              PracticalMajorDiscipline2[0]?.COURSE_NAME,
            ...(disciplineMajor2Details?.MajorPracticleMax != null && {
              MajorDiscipline2PracticalMax:
                disciplineMajor2Details?.MajorPracticleMax,
            }),
            ...(disciplineMajor2Details?.MajorPracticleCreditMax != null && {
              MajorDiscipline2PracticalCreditMax:
                disciplineMajor2Details?.MajorPracticleCreditMax,
            }),
          }),

          //Minor Discipline
          ...(disciplineMinorDetails?.DISCIPLINE && {
            MinorDiscipline: disciplineMinorDetails?.DISCIPLINE,
            ...(disciplineMinorDetails?.Minor1CiaMax != null && {
              MinorDisciplineCiaMax: disciplineMinorDetails?.Minor1CiaMax,
            }),
            ...(disciplineMinorDetails?.MinorTotalMax != null && {
              MinorDisciplineTotalMax: disciplineMinorDetails?.MinorTotalMax,
            }),

            ...(disciplineMinorDetails?.MinorCreditMax != null && {
              MinorDisciplineTotalCreditMax:
                disciplineMinorDetails?.MinorCreditMax,
            }),
          }),

          //Minor  Discipline Papers
          ...(paperMinorDiscipline[0]?.COURSE_NAME != null && {
            MinorDisciplinePaper: paperMinorDiscipline[0]?.COURSE_NAME,
            ...(disciplineMinorDetails?.Minor1Max != null && {
              MinorDisciplinePaperMax: disciplineMinorDetails?.Minor1Max,
            }),
            ...(disciplineMinorDetails?.Minor1CreditMax != null && {
              MinorDisciplinePaperCreditMax:
                disciplineMinorDetails?.Minor1CreditMax,
            }),
          }),

          //Minor  Discipline Practical

          ...(PracticalMinorDiscipline[0]?.COURSE_NAME != null && {
            MinorDisciplinePractical: PracticalMinorDiscipline[0]?.COURSE_NAME,
            ...(disciplineMinorDetails?.Minor1PracticleMax != null && {
              MinorDisciplinePracticalMax:
                disciplineMinorDetails?.Minor1PracticleMax,
            }),
            ...(disciplineMinorDetails?.Minor1PracticleCreditMax != null && {
              MinorDisciplinePracticalCreditMax:
                disciplineMinorDetails?.Minor1PracticleCreditMax,
            }),
          }),
          ...(row?.skil != null && {
            Skill: row?.skil,
          }),
        },
        ...(row?.skil != null && {
          Skill: row?.skil,
        }),
      });
    }

    let resultData = [];

    for (const rec of recordsToInsert) {
      resultData.push(rec.Result);
    }

    const AdmissionDB = client.db("NepUG");

    if (resultData.length > 0) {
      await AdmissionDB.collection(`${myobj.DB_CL}_RESULT`).insertMany(
        resultData,
      );
    }

    //=========
    //Responce
    //=========

    res.status(200).json({
      status: "success",
      message: "Nep Marksheet API is working fine",
    });
  };

  // ============================================================
  //CBSC PG Profile
  // ============================================================

  static getCbscPgProfile = async (req, res) => {
    const myobj = req.body;

    // console.log("Request Body:", myobj);
    // console.log("Type:", req.params.type);

    const client = new MongoClient(URL);

    try {
      await client.connect();

      // console.log("MongoDB Connected");

      const query = {
        PRG_CODE: myobj.Discipline,
        Session: myobj.session,
        CENumber: myobj.CeN,
        PDF: "PDF",
      };

      const StudentProfile = await client
        .db(req.params.type)
        .collection("Profile")
        .findOne(query, {
          projection: {
            _id: 0,
          },
        });

      // console.log(
      //   "Student Profile Count:",
      //   StudentProfile.length
      // );

      if (StudentProfile === null) {
        // console.log("Student NotFound");

        return res.status(404).json({
          status: "Fail",
          message: "Student Not Found...",
        });
      }

      // console.log("Student Profile:", StudentProfile);

      return res.status(200).json({
        status: "success",
        message: "Profile Fetched Successfully",
        data: StudentProfile,
      });
    } catch (error) {
      // console.log("Error:", error);

      return res.status(500).json({
        status: "Fail",
        message: "Server Error",
      });
    } finally {
      await client.close();
    }
  };

  // ============================================================
  // Save Profile and Documents CBCS
  // ============================================================

  static saveProfileAndDocumentsCBCS = async (req, res) => {
    try {
      const type = req.params.type;

      // =========================================
      // 1. Profile / Documents aaye hain ya nahi
      // =========================================

      const hasProfile = !!req.body.candidate;
      const hasDocuments = req.files && req.files.length > 0;

      // =========================================
      // 2. Kuch bhi nahi aaya
      // =========================================

      if (!hasProfile && !hasDocuments) {
        return res.status(200).json({
          status: "error",
          message: "Nothing to save",
        });
      }

      // =========================================
      // 3. Today's Date
      // =========================================

      const today = new Date();

      const dd = String(today.getDate()).padStart(2, "0");
      const mm = String(today.getMonth() + 1).padStart(2, "0");
      const yyyy = today.getFullYear();

      const todayDate = `${dd}/${mm}/${yyyy}`;

      // =========================================
      // 4. MongoDB Connection
      // =========================================

      const client = new MongoClient(URL);

      try {
        await client.connect();

        const db = client.db(type);
        const collection = db.collection("Profile");

        // =========================================================
        // 5. केवल Profile
        // =========================================================

        if (hasProfile && !hasDocuments) {
          const myobj = JSON.parse(req.body.candidate);

          const CENumber = myobj.CENumber;

          // --------------------------------
          // Old Active Profile find
          // --------------------------------

          const oldProfile = await collection.findOne({
            CENumber: CENumber,
            PDF: "PDF",
          });

          // --------------------------------
          // Old Documents preserve
          // --------------------------------

          const oldDocuments = oldProfile?.Documents || [];

          // --------------------------------
          // Old Profile inactive
          // --------------------------------

          await collection.updateOne(
            {
              CENumber: CENumber,
              PDF: "PDF",
            },
            {
              $set: {
                PDF: "---",
              },
            },
          );

          // --------------------------------
          // New Profile
          // --------------------------------

          const newProfile = {
            ...myobj,

            PDF: "PDF",

            DateOfModification: todayDate,

            Documents: oldDocuments,
          };

          // --------------------------------
          // Insert New Profile
          // --------------------------------

          await collection.insertOne(newProfile);

          return res.status(200).json({
            status: "success",
            message: "Profile Saved Successfully",
          });
        }

        // =========================================================
        // 6. केवल Documents
        // =========================================================

        if (!hasProfile && hasDocuments) {
          const CENumber = req.body.CENumber;

          // --------------------------------
          // Document Folder
          // --------------------------------

          const documentFolder = path.join(
            `/media/acc_inc/B/SMS/${type}/Document`,
            CENumber,
          );

          // --------------------------------
          // Folder Create
          // --------------------------------

          await fs.promises.mkdir(documentFolder, {
            recursive: true,
          });

          // --------------------------------
          // New Documents Array
          // --------------------------------

          const documents = [];

          // --------------------------------
          // Files Save
          // --------------------------------

          for (const file of req.files) {
            const fileName = file.originalname;

            const physicalFilePath = path.join(documentFolder, fileName);

            // Actual file server par save
            await fs.promises.writeFile(physicalFilePath, file.buffer);

            // Browser ke liye relative URL
            const filePath = `/Documents/${CENumber}/${fileName}`;

            documents.push({
              FileName: fileName,
              FilePath: filePath,
              DateOfUpload: todayDate,
            });
          }

          // --------------------------------
          // Existing Profile mein
          // New Documents add
          // --------------------------------

          await collection.updateOne(
            {
              CENumber: CENumber,
              PDF: "PDF",
            },
            {
              $push: {
                Documents: {
                  $each: documents,
                },
              },
            },
          );

          return res.status(200).json({
            status: "success",
            message: "Documents Saved Successfully",
          });
        }

        // =========================================================
        // 7. Profile + Documents
        // =========================================================

        if (hasProfile && hasDocuments) {
          const myobj = JSON.parse(req.body.candidate);

          const CENumber = myobj.CENumber;

          // --------------------------------
          // Old Active Profile find
          // --------------------------------

          const oldProfile = await collection.findOne({
            CENumber: CENumber,
            PDF: "PDF",
          });

          // --------------------------------
          // Old Documents preserve
          // --------------------------------

          const oldDocuments = oldProfile?.Documents || [];

          // --------------------------------
          // Old Profile inactive
          // --------------------------------

          await collection.updateOne(
            {
              CENumber: CENumber,
              PDF: "PDF",
            },
            {
              $set: {
                PDF: "---",
              },
            },
          );

          // --------------------------------
          // Document Folder
          // --------------------------------

          const documentFolder = path.join(
            `/media/acc_inc/B/SMS/${type}/Document`,
            CENumber,
          );

          // --------------------------------
          // Folder Create
          // --------------------------------

          await fs.promises.mkdir(documentFolder, {
            recursive: true,
          });

          // --------------------------------
          // New Documents
          // --------------------------------

          const newDocuments = [];

          for (const file of req.files) {
            const fileName = file.originalname;

            const physicalFilePath = path.join(documentFolder, fileName);

            // Actual file server par save
            await fs.promises.writeFile(physicalFilePath, file.buffer);

            // Browser ke liye relative URL
            const filePath = `/Documents/${CENumber}/${fileName}`;

            newDocuments.push({
              FileName: fileName,
              FilePath: filePath,
              DateOfUpload: todayDate,
            });
          }

          // --------------------------------
          // Old + New Documents
          // --------------------------------

          const documents = [...oldDocuments, ...newDocuments];

          // --------------------------------
          // New Profile
          // --------------------------------

          const newProfile = {
            ...myobj,

            PDF: "PDF",

            DateOfModification: todayDate,

            Documents: documents,
          };

          // --------------------------------
          // Insert New Profile
          // --------------------------------

          await collection.insertOne(newProfile);

          return res.status(200).json({
            status: "success",
            message: "Profile and Documents Saved Successfully",
          });
        }
      } finally {
        await client.close();
      }
    } catch (error) {
      console.error("saveProfileAndDocumentsCBCS Error:", error);

      return res.status(500).json({
        status: "error",
        message: "Something went wrong",
      });
    }
  };

  static getDisciplineDetails = async (req, res) => {
    const discipline = req.body.subject;
    const semester = req.body.SEM.sem;

    const client = new MongoClient(URL);

    try {
      await client.connect();
      const db = client.db("NEP");
      const collection = db.collection("DiciplineDetails");
      const disciplineDetails = await collection.findOne({
        DISCIPLINE: discipline,
        Semester: semester,
      });

      if (!disciplineDetails) {
        return res.status(200).json({
          status: "error",
          message: "Discipline details not found",
        });
      }

      return res.status(200).json({
        status: "success",
        message: "Discipline details fetched successfully",
        data: disciplineDetails,
      });
    } catch (error) {
      console.error("getDisciplineDetails Error:", error);
      return res.status(200).json({
        status: "error",
        message: "Something went wrong while fetching discipline details",
      });
    } finally {
      await client.close();
    }
  };

  static getSticker = async (req, res) => {
    const client = new MongoClient(URL);
    try {
      await client.connect();
      const db = client.db("NepUG");
      const collection = db.collection("AdmitCard");
      const stickerData = await collection.find({}).toArray();

      if (!stickerData || stickerData.length === 0) {
        return res.status(200).json({
          status: "error",
          message: "No sticker data found",
        });
      }

      return res.status(200).json({
        status: "success",
        message: "Sticker data fetched successfully",
        data: stickerData,
      });
    } catch (error) {
      console.error("getSticker Error:", error);
      return res.status(500).json({
        status: "error",
        message: "Something went wrong while fetching sticker data",
      });
    } finally {
      await client.close();
    }
  };

  // =====================================================
  // RE-ADMISSION API
  // =====================================================

  static ReAdmission = async (req, res) => {
    let client;

    try {
      // =====================================================
      // 1. BASIC INFORMATION
      // =====================================================

      const PrgCode = req.body.PRG;
      const semester = req.body.semester;
      const session = req.body.session;
      const reAdmissionType = req.body.reAdmissionType;

      if (!["Ex-Student", "Semester Back"].includes(reAdmissionType)) {
        return res.status(200).json({
          status: "error",
          message: "Invalid ReAdmission Type.",
        });
      }

      if (!semester || !/^(BAN|BSN|BCN)\d+$/.test(semester)) {
        return res.status(200).json({
          status: "error",
          message: "Invalid semester selected.",
        });
      }

      if (reAdmissionType === "Semester Back" && !session) {
        return res.status(200).json({
          status: "error",
          message: "Please select Session.",
        });
      }

      if (!req.file) {
        return res.status(200).json({
          status: "error",
          message: "Please upload Excel file.",
        });
      }

      const DB_CL = semester.slice(0, 3);
      const semesterNumber = Number(semester.slice(3));
      const nextSemesterNumber = semesterNumber + 1;

      // =====================================================
      // 2. EX-STUDENT YEAR BACK COMBINATIONS
      // =====================================================

      const yearBackCombinations = new Set(
        [
          ["Cancelled", "Semester Back (Provisionally Promoted)"],
          ["ABSENT", "UFM"],
          ["UFM", "ABSENT"],
          ["UFM", "UFM"],
          ["Semester Back (Provisionally Promoted)", "UFM"],
          ["UFM", "Semester Back (Provisionally Promoted)"],
          ["ABSENT", "ABSENT"],
          ["ABSENT", "Semester Back (Provisionally Promoted)"],
          ["Cancelled", "ABSENT"],
          ["Semester Back (Provisionally Promoted)", "ABSENT"],
          [
            "Semester Back (Provisionally Promoted)",
            "Semester Back (Provisionally Promoted)",
          ],
          ["Semester Back (Provisionally Promoted)", "Cancelled"],
          ["ABSENT", "Cancelled"],
        ].map(([odd, even]) => `${odd}|${even}`),
      );

      // =====================================================
      // 3. DATE
      // =====================================================

      const date = new Date();

      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();

      const formattedDate = `${day}/${month}/${year}`;

      // =====================================================
      // 4. READ EXCEL
      // =====================================================

      const workbook = XLSX.read(req.file.buffer, {
        type: "buffer",
      });

      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];

      const data = XLSX.utils.sheet_to_json(sheet);

      const wrongRows = [];
      const successRows = [];

      // =====================================================
      // 5. DATABASE CONNECTION
      // =====================================================

      client = new MongoClient(URL);

      await client.connect();

      const AdmissionDB = client.db("NepUG");
      const CoursesDB = client.db("COURSES");
      const DisciplineDB = client.db("NEP");

      const profileCollection = AdmissionDB.collection(`${DB_CL}_PROFILE`);

      const selectedResultCollection = AdmissionDB.collection(
        `${semester}_RESULT`,
      );

      const evenResultCollection = AdmissionDB.collection(
        `${DB_CL}${nextSemesterNumber}_RESULT`,
      );

      const disciplineCollection = DisciplineDB.collection("Discipline");

      const disciplineDetailsCollection =
        DisciplineDB.collection("DiciplineDetails");

      const paperCollection = DisciplineDB.collection("PaperDetails");

      // =====================================================
      // 6. COMMON HELPER FUNCTIONS
      // =====================================================

      const addField = (target, fieldName, value, obtainedFieldName = null) => {
        if (value !== null && value !== undefined && value !== "") {
          target[fieldName] = value;

          if (obtainedFieldName) {
            target[obtainedFieldName] = "";
          }
        }
      };

      // -----------------------------------------------------
      // FIND DISCIPLINE
      // -----------------------------------------------------

      const getDiscipline = async (numberCode) => {
        if (
          numberCode === null ||
          numberCode === undefined ||
          numberCode === ""
        ) {
          return null;
        }

        const searchValues = [numberCode, String(numberCode).trim()];

        const numericValue = Number(numberCode);

        if (Number.isFinite(numericValue)) {
          searchValues.push(numericValue);
        }

        return await disciplineCollection.findOne({
          Number_Code: {
            $in: [...new Set(searchValues)],
          },
        });
      };

      // -----------------------------------------------------
      // FIND DISCIPLINE DETAILS
      // -----------------------------------------------------

      const getDisciplineDetails = async (discipline) => {
        if (!discipline?.DISCIPLINE) {
          return null;
        }

        return await disciplineDetailsCollection.findOne({
          DISCIPLINE: discipline.DISCIPLINE,
        });
      };

      // -----------------------------------------------------
      // FIND BA/BSC PAPERS
      // -----------------------------------------------------

      const getUgPapers = async (category, stringCode) => {
        if (!stringCode) {
          return {
            theory: [],
            practical: [],
          };
        }

        const allPapers = await paperCollection
          .find({
            CBCS_CATEGORY: category,
            String_Code: stringCode,
            Semester: "I",
          })
          .toArray();

        return {
          theory: allPapers.filter(
            (p) => p.TYPE === "THEORY" && p.COURSE_NAME !== "CIA",
          ),

          practical: allPapers.filter((p) => p.TYPE === "PRACTICAL"),
        };
      };

      // =====================================================
      // 7. BA/BSC MAJOR MAPPING
      // =====================================================

      const addUgMajor = (result, index, discipline, details, papers) => {
        const prefix = `MajorDiscipline${index}`;

        if (discipline?.DISCIPLINE) {
          result[prefix] = discipline.DISCIPLINE;
        }

        addField(result, `${prefix}CiaMax`, details?.MajorCiaMax);

        addField(result, `${prefix}TotalMax`, details?.MajorTotalMax);

        addField(
          result,
          `${prefix}TotalCreditMax`,
          details?.MajorTotalCreditMax,
        );

        // THEORY PAPERS

        papers.theory.forEach((paper, i) => {
          const paperNumber = i + 1;
          const paperPrefix = `${prefix}Paper${paperNumber}`;

          addField(result, paperPrefix, paper.COURSE_NAME);

          addField(
            result,
            `${paperPrefix}Max`,
            details?.[`Major${paperNumber}Max`],
          );

          addField(
            result,
            `${paperPrefix}CreditMax`,
            details?.[`Major${paperNumber}CreditMax`],
          );
        });

        // PRACTICAL

        if (papers.practical[0]?.COURSE_NAME) {
          addField(
            result,
            `${prefix}Practical`,
            papers.practical[0].COURSE_NAME,
          );

          addField(result, `${prefix}PracticalMax`, details?.MajorPracticleMax);

          addField(
            result,
            `${prefix}PracticalCreditMax`,
            details?.MajorPracticleCreditMax,
          );
        }
      };

      // =====================================================
      // 8. BA/BSC MINOR MAPPING
      // =====================================================

      const addUgMinor = (result, discipline, details, papers) => {
        if (discipline?.DISCIPLINE) {
          result.MinorDiscipline = discipline.DISCIPLINE;
        }

        addField(result, "MinorDisciplineCiaMax", details?.Minor1CiaMax);

        addField(result, "MinorDisciplineTotalMax", details?.MinorTotalMax);

        addField(
          result,
          "MinorDisciplineTotalCreditMax",
          details?.MinorCreditMax,
        );

        // THEORY

        if (papers.theory[0]?.COURSE_NAME) {
          addField(
            result,
            "MinorDisciplinePaper",
            papers.theory[0].COURSE_NAME,
          );

          addField(result, "MinorDisciplinePaperMax", details?.Minor1Max);

          addField(
            result,
            "MinorDisciplinePaperCreditMax",
            details?.Minor1CreditMax,
          );
        }

        // PRACTICAL

        if (papers.practical[0]?.COURSE_NAME) {
          addField(
            result,
            "MinorDisciplinePractical",
            papers.practical[0].COURSE_NAME,
          );

          addField(
            result,
            "MinorDisciplinePracticalMax",
            details?.Minor1PracticleMax,
          );

          addField(
            result,
            "MinorDisciplinePracticalCreditMax",
            details?.Minor1PracticleCreditMax,
          );
        }
      };

      // =====================================================
      // 9. BCOM MAJOR MAPPING
      // =====================================================

      const addBcomMajor = (result, index, discipline, details, paper) => {
        const prefix = `MajorDiscipline${index}`;

        if (discipline?.DISCIPLINE) {
          result[prefix] = discipline.DISCIPLINE;
        }

        addField(
          result,
          `${prefix}CiaMax`,
          details?.MajorCiaMax,
          `${prefix}CiaObtained`,
        );

        addField(
          result,
          `${prefix}TotalMax`,
          details?.MajorTotalMax,
          `${prefix}TotalObtained`,
        );

        addField(
          result,
          `${prefix}TotalCreditMax`,
          details?.MajorTotalCreditMax,
          `${prefix}TotalCreditObtained`,
        );

        if (paper?.COURSE_NAME) {
          addField(result, `${prefix}Paper1`, paper.COURSE_NAME);

          addField(
            result,
            `${prefix}Paper1Max`,
            details?.Major1Max,
            `${prefix}Paper1Obtained`,
          );

          addField(
            result,
            `${prefix}Paper1CreditMax`,
            details?.Major1CreditMax,
            `${prefix}Paper1CreditObtained`,
          );
        }
      };

      // =====================================================
      // 10. BCOM MINOR MAPPING
      // =====================================================

      const addBcomMinor = (result, discipline, details, paper) => {
        if (discipline?.DISCIPLINE) {
          result.MinorDiscipline = discipline.DISCIPLINE;
        }

        if (paper?.COURSE_NAME) {
          addField(result, "MinorDisciplinePaper", paper.COURSE_NAME);

          addField(
            result,
            "MinorDisciplinePaperMax",
            details?.Minor1Max,
            "MinorDisciplinePaperObtained",
          );

          addField(
            result,
            "MinorDisciplinePaperCreditMax",
            details?.Minor1CreditMax,
            "MinorDisciplinePaperCreditObtained",
          );

          addField(
            result,
            "MinorDisciplineCiaMax",
            details?.Minor1CiaMax,
            "MinorDisciplineCiaObtained",
          );

          addField(
            result,
            "MinorDisciplineTotalMax",
            details?.MinorTotalMax,
            "MinorDisciplineTotalObtained",
          );

          addField(
            result,
            "MinorDisciplineCreditMax",
            details?.MinorCreditMax,
            "MinorDisciplineCreditObtained",
          );
        }
      };

      // =====================================================
      // 11. PROCESS EACH EXCEL ROW
      // =====================================================

      for (const row of data) {
        const enrolmentNumber = String(row.en ?? "").trim();
        const rollNumber = String(row.rn ?? "").trim();

        // ---------------------------------------------------
        // BASIC EXCEL VALIDATION
        // ---------------------------------------------------

        if (!enrolmentNumber || !rollNumber) {
          row.Reason = "Enrolment Number or Roll Number is missing";

          wrongRows.push(row);
          continue;
        }

        // ---------------------------------------------------
        // PROGRAM VALIDATION
        // ---------------------------------------------------

        const program = await CoursesDB.collection("COURSES").findOne({
          PRG_CODE: row.PRG_CODE,
          TYPE: "NEP",
        });

        if (!program || program.PRG_CODE !== PrgCode) {
          row.Reason = "Check Program Code";

          wrongRows.push(row);
          continue;
        }

        // ---------------------------------------------------
        // PROFILE VALIDATION
        // ---------------------------------------------------

        const isCandidateExist = await profileCollection.findOne({
          EnrolmentNumber: enrolmentNumber,
          PDF: "PDF",
        });

        // console.log("Is Candidate", isCandidateExist)

        if (!isCandidateExist) {
          row.Reason = "Active PROFILE record not found";

          wrongRows.push(row);
          continue;
        }

        // ===================================================
        // 12. EX-STUDENT VALIDATION
        // ===================================================

        let studentOddResult = null;
        let studentEvenResult = null;
        let oldSemesterBackResult = null;

        if (reAdmissionType === "Ex-Student") {
          // FIND ODD RESULT

          studentOddResult = await selectedResultCollection.findOne({
            EnrolmentNumber: enrolmentNumber,
            PDF: "PDF",
          });

          // FIND EVEN RESULT

          studentEvenResult = await evenResultCollection.findOne({
            EnrolmentNumber: enrolmentNumber,
            PDF: "PDF",
          });

          if (!studentOddResult || !studentEvenResult) {
            row.Reason = "Odd or Even semester RESULT not found";

            wrongRows.push(row);
            continue;
          }

          // CHECK YEAR BACK COMBINATION

          const oddResult = studentOddResult.OverAllResult;
          const evenResult = studentEvenResult.OverAllResult;

          const combination = `${oddResult}|${evenResult}`;

          if (!yearBackCombinations.has(combination)) {
            row.Reason = `Invalid Year Back Combination: ${combination}`;

            wrongRows.push(row);
            continue;
          }
        }

        // ===================================================
        // 13. SEMESTER BACK VALIDATION
        // ===================================================
        else if (reAdmissionType === "Semester Back") {
          // FIND OLD SELECTED SEMESTER RESULT

          oldSemesterBackResult = await selectedResultCollection.findOne({
            EnrolmentNumber: enrolmentNumber,
            PDF: "PDF",
          });

          if (!oldSemesterBackResult) {
            row.Reason = "Previous Semester RESULT not found";

            wrongRows.push(row);
            continue;
          }

          // CHECK SEMESTER BACK ELIGIBILITY

          if (
            ![
              "ABSENT",
              "Cancelled (UC)",
              "Semester Back (Provisionally Promoted)",
            ].includes(oldSemesterBackResult.OverAllResult)
          ) {
            row.Reason = `Not Eligible for Semester Back: ${oldSemesterBackResult.OverAllResult}`;

            wrongRows.push(row);
            continue;
          }
        }

        // ===================================================
        // 14. CREATE NEW RESULT DOCUMENT
        // ===================================================

        const newSession =
          reAdmissionType === "Semester Back"
            ? session
            : req.body.session || studentOddResult.Session;

        const resultData = {
          PRG_CODE: PrgCode,

          Session: newSession,

          EnrolmentNumber: enrolmentNumber,

          RollNumber: rollNumber,

          YearCategory: reAdmissionType,

          DateOfAdmission: formattedDate,
        };

        // ===================================================
        // 15. BCOM: PRE008
        // ===================================================

        if (PrgCode === "PRE008") {
          const disciplineMajor1 = await getDiscipline(row.sb11);
          const disciplineMajor2 = await getDiscipline(row.sb12);
          const disciplineMajor3 = await getDiscipline(row.sb13);
          const disciplineMinor = await getDiscipline(row.sb14);

          const [
            disciplineMajor1Details,
            disciplineMajor2Details,
            disciplineMajor3Details,
            disciplineMinorDetails,
          ] = await Promise.all([
            getDisciplineDetails(disciplineMajor1),
            getDisciplineDetails(disciplineMajor2),
            getDisciplineDetails(disciplineMajor3),
            getDisciplineDetails(disciplineMinor),
          ]);

          const [
            paperMajorDiscipline1,
            paperMajorDiscipline2,
            paperMajorDiscipline3,
            paperMinorDiscipline,
          ] = await Promise.all([
            paperCollection.findOne({
              CBCS_CATEGORY: "MAJOR",
              DISCIPLINE: disciplineMajor1Details?.DISCIPLINE,
              Semester: "I",
            }),

            paperCollection.findOne({
              CBCS_CATEGORY: "MAJOR",
              DISCIPLINE: disciplineMajor2Details?.DISCIPLINE,
              Semester: "I",
            }),

            paperCollection.findOne({
              CBCS_CATEGORY: "MAJOR",
              DISCIPLINE: disciplineMajor3Details?.DISCIPLINE,
              Semester: "I",
            }),

            paperCollection.findOne({
              CBCS_CATEGORY: "MINOR",
              DISCIPLINE: disciplineMinorDetails?.DISCIPLINE,
              Semester: "I",
            }),
          ]);

          // CHECK DISCIPLINES

          if (
            !disciplineMajor1 ||
            !disciplineMajor2 ||
            !disciplineMajor3 ||
            !disciplineMinor
          ) {
            row.Reason = "One or more B.Com disciplines not found";

            wrongRows.push(row);
            continue;
          }

          // CHECK DISCIPLINE DETAILS

          if (
            !disciplineMajor1Details ||
            !disciplineMajor2Details ||
            !disciplineMajor3Details ||
            !disciplineMinorDetails
          ) {
            row.Reason = "B.Com Discipline Details not found";

            wrongRows.push(row);
            continue;
          }

          // ADD MAJOR 1

          addBcomMajor(
            resultData,
            1,
            disciplineMajor1,
            disciplineMajor1Details,
            paperMajorDiscipline1,
          );

          // ADD MAJOR 2

          addBcomMajor(
            resultData,
            2,
            disciplineMajor2,
            disciplineMajor2Details,
            paperMajorDiscipline2,
          );

          // ADD MAJOR 3

          addBcomMajor(
            resultData,
            3,
            disciplineMajor3,
            disciplineMajor3Details,
            paperMajorDiscipline3,
          );

          // ADD MINOR

          addBcomMinor(
            resultData,
            disciplineMinor,
            disciplineMinorDetails,
            paperMinorDiscipline,
          );
        }

        // ===================================================
        // 16. BA / BSC: PRE006 / PRE007
        // ===================================================
        else {
          const disciplineMajor1 = await getDiscipline(row.sb11);
          const disciplineMajor2 = await getDiscipline(row.sb12);
          const disciplineMinor = await getDiscipline(row.sb13);

          const [
            disciplineMajor1Details,
            disciplineMajor2Details,
            disciplineMinorDetails,
          ] = await Promise.all([
            getDisciplineDetails(disciplineMajor1),
            getDisciplineDetails(disciplineMajor2),
            getDisciplineDetails(disciplineMinor),
          ]);

          if (!disciplineMajor1 || !disciplineMajor2 || !disciplineMinor) {
            row.Reason = "One or more BA/B.Sc disciplines not found";

            wrongRows.push(row);
            continue;
          }

          if (
            !disciplineMajor1Details ||
            !disciplineMajor2Details ||
            !disciplineMinorDetails
          ) {
            row.Reason = "BA/B.Sc Discipline Details not found";

            wrongRows.push(row);
            continue;
          }

          const [papersMajor1, papersMajor2, papersMinor] = await Promise.all([
            getUgPapers("MAJOR", disciplineMajor1.String_Code),

            getUgPapers("MAJOR", disciplineMajor2.String_Code),

            getUgPapers("MINOR", disciplineMinor.String_Code),
          ]);

          if (
            !papersMajor1.theory.length ||
            !papersMajor2.theory.length ||
            !papersMinor.theory.length
          ) {
            row.Reason = "One or more BA/B.Sc papers not found";

            wrongRows.push(row);
            continue;
          }

          // ADD MAJOR 1

          addUgMajor(
            resultData,
            1,
            disciplineMajor1,
            disciplineMajor1Details,
            papersMajor1,
          );

          // ADD MAJOR 2

          addUgMajor(
            resultData,
            2,
            disciplineMajor2,
            disciplineMajor2Details,
            papersMajor2,
          );

          // ADD MINOR

          addUgMinor(
            resultData,
            disciplineMinor,
            disciplineMinorDetails,
            papersMinor,
          );
        }

        // ===================================================
        // 17. ADD SKILL AND PDF
        // ===================================================

        if (row.skil != null) {
          resultData.Skill = row.skil;
        }

        resultData.PDF = "PDF";

        // ===================================================
        // 18. DATABASE INSERT / UPDATE
        // ===================================================

        if (reAdmissionType === "Ex-Student") {
          // -----------------------------------------------
          // EX-STUDENT: INSERT NEW RESULT
          // -----------------------------------------------

          await selectedResultCollection.insertOne(resultData);

          // console.log("Ex-student Data ready for admission", resultData)

          // -----------------------------------------------
          // UPDATE OLD ODD RESULT
          // -----------------------------------------------

          await selectedResultCollection.updateOne(
            {
              _id: studentOddResult._id,
              PDF: "PDF",
            },
            {
              $set: {
                PDF: "---",
              },
            },
          );

          // -----------------------------------------------
          // UPDATE OLD EVEN RESULT
          // -----------------------------------------------

          await evenResultCollection.updateOne(
            {
              _id: studentEvenResult._id,
              PDF: "PDF",
            },
            {
              $set: {
                PDF: "---",
              },
            },
          );
        } else if (reAdmissionType === "Semester Back") {
          // -----------------------------------------------
          // STEP 1: UPDATE OLD RESULT FIRST
          // -----------------------------------------------

          const oldResultUpdate = await selectedResultCollection.updateOne(
            {
              _id: oldSemesterBackResult._id,
              PDF: "PDF",
              OverAllResult: {
                $in: [
                  "Semester Back (Provisionally Promoted)",
                  "ABSENT",
                  "Cancelled (UC)",
                  "UFM",
                ],
              },
            },
            {
              $set: {
                PDF: "---",
              },
            },
          );

          // -----------------------------------------------
          // STEP 2: CHECK UPDATE SUCCESS
          // -----------------------------------------------

          if (oldResultUpdate.modifiedCount !== 1) {
            row.Reason = "Unable to update previous Semester Back RESULT";

            wrongRows.push(row);
            continue;
          }

          // -----------------------------------------------
          // STEP 3: INSERT NEW RESULT ONLY AFTER UPDATE
          // -----------------------------------------------

          await selectedResultCollection.insertOne(resultData);

          // console.log("Semester Back Data inserted", resultData)
        }

        // ===================================================
        // 19. SUCCESS ROW
        // ===================================================

        successRows.push({
          EnrolmentNumber: enrolmentNumber,
          RollNumber: resultData.RollNumber,
          Name: resultData.Name,
          Status: "Successfully ReAdmitted",
        });
      }

      // =====================================================
      // 20. SUCCESS + WRONG DATA EXCEL REPORT
      // =====================================================

      if (successRows.length > 0 || wrongRows.length > 0) {
        const wb = XLSX.utils.book_new();

        // SUCCESS SHEET

        if (successRows.length > 0) {
          const successWS = XLSX.utils.json_to_sheet(successRows);

          XLSX.utils.book_append_sheet(wb, successWS, "Success_Data");
        }

        // WRONG SHEET

        if (wrongRows.length > 0) {
          const wrongWS = XLSX.utils.json_to_sheet(wrongRows);

          XLSX.utils.book_append_sheet(wb, wrongWS, "Wrong_Data");
        }

        const exportBuffer = XLSX.write(wb, {
          type: "buffer",
          bookType: "xlsx",
        });

        const reportName =
          reAdmissionType === "Semester Back"
            ? "Semester_Back_ReAdmission_Report.xlsx"
            : "Ex_Student_ReAdmission_Report.xlsx";

        res.setHeader(
          "Content-Disposition",
          `attachment; filename=${reportName}`,
        );

        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );

        res.setHeader(
          "X-Message",
          `Success: ${successRows.length}, Wrong: ${wrongRows.length}`,
        );

        return res.send(exportBuffer);
      }

      // =====================================================
      // 21. SUCCESS RESPONSE
      // =====================================================

      return res.status(200).json({
        status: "success",

        message: `${reAdmissionType} ReAdmission completed successfully.`,

        totalRecords: data.length,

        insertedRecords: successRows.length,

        wrongRecords: wrongRows.length,
      });
    } catch (error) {
      console.error("ReAdmission Error:", error);

      return res.status(500).json({
        status: "error",

        message: "Something went wrong while processing ReAdmission.",

        error: error.message,
      });
    } finally {
      if (client) {
        await client.close();
      }
    }
  };
}

export default userController;
